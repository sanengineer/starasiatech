import { AppDataSource } from "../config/data-source";
import { ApiError } from "../errors/ApiError";
import { Book } from "../entities/Book";
import type { BookCreateInput, BookUpdateInput } from "../dtos/bookDtos";

export class BookService {
  private repo = AppDataSource.getRepository(Book);

  async list(): Promise<Book[]> {
    return this.repo.find({ order: { createdAt: "DESC" } });
  }

  async getById(id: string): Promise<Book> {
    const book = await this.repo.findOne({ where: { id } });
    if (!book) throw new ApiError(404, "Book not found");
    return book;
  }

  async getContentById(id: string): Promise<{ content: string }> {
    const book = await this.repo
      .createQueryBuilder("book")
      .addSelect("book.content")
      .where("book.id = :id", { id })
      .getOne();

    if (!book) throw new ApiError(404, "Book not found");
    return { content: book.content ?? "" };
  }

  async create(input: BookCreateInput): Promise<Book> {
    const book = this.repo.create(input);
    return this.repo.save(book);
  }

  async update(id: string, input: BookUpdateInput): Promise<Book> {
    const book = await this.getById(id);
    Object.assign(book, input);
    return this.repo.save(book);
  }

  async remove(id: string): Promise<void> {
    const book = await this.getById(id);
    await this.repo.remove(book);
  }
}
