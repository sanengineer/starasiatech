import { AppDataSource } from "../config/data-source";
import { ApiError } from "../errors/ApiError";
import { Book } from "../entities/Book";
import { Rental } from "../entities/Rental";
import { RentalStatus } from "../entities/enums";
import { In } from "typeorm";

export interface Actor {
  userId: string;
  role: "ADMIN" | "USER";
}

export class RentalService {
  private rentalRepo = AppDataSource.getRepository(Rental);
  private bookRepo = AppDataSource.getRepository(Book);

  private async refreshOverdues(): Promise<void> {
    await this.rentalRepo
      .createQueryBuilder()
      .update(Rental)
      .set({ status: RentalStatus.OVERDUE })
      .where("status = :borrowed", { borrowed: RentalStatus.BORROWED })
      .andWhere('"returnedAt" IS NULL')
      .andWhere('"dueAt" IS NOT NULL')
      .andWhere('"dueAt" < NOW()')
      .execute();
  }

  async requestRental(
    userId: string,
    bookId: string,
    durationMinutes: number
  ): Promise<Rental> {
    const book = await this.bookRepo.findOne({ where: { id: bookId } });
    if (!book) throw new ApiError(404, "Book not found");

    const existing = await this.rentalRepo.findOne({
      where: {
        userId,
        bookId,
        status: In([
          RentalStatus.REQUESTED,
          RentalStatus.BORROWED,
          RentalStatus.OVERDUE,
        ]),
      },
    });
    if (existing)
      throw new ApiError(
        409,
        "You already have an active request for this book"
      );

    // Request time is stored in borrowedAt for simplicity.
    const requestedAt = new Date();

    const rental = this.rentalRepo.create({
      userId,
      bookId,
      status: RentalStatus.REQUESTED,
      borrowedAt: requestedAt,
      requestedDurationMinutes: durationMinutes,
      dueAt: null,
      returnedAt: null,
    });

    return this.rentalRepo.save(rental);
  }

  // Backwards-compatible alias (older UI used /rentals/borrow)
  async borrowBook(
    userId: string,
    bookId: string,
    durationMinutes: number
  ): Promise<Rental> {
    return this.requestRental(userId, bookId, durationMinutes);
  }

  async approveRental(rentalId: string): Promise<Rental> {
    const rental = await this.rentalRepo.findOne({
      where: { id: rentalId },
      relations: { book: true, user: true },
    });
    if (!rental) throw new ApiError(404, "Rental not found");
    if (rental.status !== RentalStatus.REQUESTED)
      throw new ApiError(409, "Rental is not pending approval");

    const borrowedAt = new Date();
    const durationMinutes = rental.requestedDurationMinutes ?? 7 * 24 * 60;
    const dueAt = new Date(borrowedAt.getTime() + durationMinutes * 60 * 1000);

    return AppDataSource.transaction(async (trx) => {
      const book = await trx.getRepository(Book).findOne({
        where: { id: rental.bookId },
      });
      if (!book) throw new ApiError(404, "Book not found");
      if (book.stock <= 0) throw new ApiError(409, "Book out of stock");

      await trx
        .getRepository(Book)
        .update({ id: book.id }, { stock: () => "stock - 1" });

      await trx.getRepository(Rental).update(
        { id: rental.id },
        {
          status: RentalStatus.BORROWED,
          borrowedAt,
          dueAt,
          returnedAt: null,
        }
      );

      const updated = await trx.getRepository(Rental).findOne({
        where: { id: rental.id },
        relations: { book: true, user: true },
      });
      if (!updated) throw new ApiError(500, "Failed to approve rental");
      return updated;
    });
  }

  async rejectRental(rentalId: string): Promise<Rental> {
    const rental = await this.rentalRepo.findOne({
      where: { id: rentalId },
      relations: { book: true, user: true },
    });
    if (!rental) throw new ApiError(404, "Rental not found");
    if (rental.status !== RentalStatus.REQUESTED)
      throw new ApiError(409, "Rental is not pending approval");

    await this.rentalRepo.update(
      { id: rental.id },
      { status: RentalStatus.REJECTED, dueAt: null, returnedAt: null }
    );

    const updated = await this.rentalRepo.findOne({
      where: { id: rental.id },
      relations: { book: true, user: true },
    });
    if (!updated) throw new ApiError(500, "Failed to reject rental");
    return updated;
  }

  async myRentals(userId: string): Promise<Rental[]> {
    await this.refreshOverdues();
    return this.rentalRepo.find({
      where: [
        { userId, status: RentalStatus.BORROWED },
        { userId, status: RentalStatus.OVERDUE },
        { userId, status: RentalStatus.RETURNED },
      ],
      relations: { book: true },
      order: { borrowedAt: "DESC" },
    });
  }

  async myRequests(userId: string): Promise<Rental[]> {
    return this.rentalRepo.find({
      where: [
        { userId, status: RentalStatus.REQUESTED },
        { userId, status: RentalStatus.REJECTED },
      ],
      relations: { book: true },
      order: { borrowedAt: "DESC" },
    });
  }

  async listAll(): Promise<Rental[]> {
    await this.refreshOverdues();
    return this.rentalRepo.find({
      relations: { book: true, user: true },
      order: { borrowedAt: "DESC" },
    });
  }

  async returnRental(rentalId: string, actor: Actor): Promise<Rental> {
    await this.refreshOverdues();

    const rental = await this.rentalRepo.findOne({
      where: { id: rentalId },
      relations: { book: true },
    });
    if (!rental) throw new ApiError(404, "Rental not found");
    if (actor.role !== "ADMIN" && rental.userId !== actor.userId)
      throw new ApiError(403, "Forbidden");

    if (rental.returnedAt) throw new ApiError(409, "Rental already returned");
    if (
      rental.status !== RentalStatus.BORROWED &&
      rental.status !== RentalStatus.OVERDUE
    )
      throw new ApiError(409, "Rental is not active");

    return AppDataSource.transaction(async (trx) => {
      await trx
        .getRepository(Rental)
        .update(
          { id: rental.id },
          { returnedAt: () => "NOW()", status: RentalStatus.RETURNED }
        );

      await trx
        .getRepository(Book)
        .update({ id: rental.bookId }, { stock: () => "stock + 1" });

      const updated = await trx.getRepository(Rental).findOne({
        where: { id: rental.id },
        relations: { book: true, user: true },
      });
      if (!updated) throw new ApiError(500, "Failed to return rental");
      return updated;
    });
  }

  async getRentalContent(
    rentalId: string,
    actor: Actor
  ): Promise<{ content: string }> {
    await this.refreshOverdues();

    const rental = await this.rentalRepo
      .createQueryBuilder("rental")
      .leftJoinAndSelect("rental.book", "book")
      .addSelect("book.content")
      .where("rental.id = :id", { id: rentalId })
      .getOne();

    if (!rental) throw new ApiError(404, "Rental not found");
    if (actor.role !== "ADMIN" && rental.userId !== actor.userId)
      throw new ApiError(403, "Forbidden");

    if (
      rental.status !== RentalStatus.BORROWED &&
      rental.status !== RentalStatus.OVERDUE
    ) {
      throw new ApiError(409, "Rental is not active");
    }

    if (rental.dueAt && rental.dueAt.getTime() < Date.now()) {
      throw new ApiError(
        403,
        "Rental duration expired. Please return the book to regain access."
      );
    }

    return { content: rental.book?.content ?? "" };
  }
}
