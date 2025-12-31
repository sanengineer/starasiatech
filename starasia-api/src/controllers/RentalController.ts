import type { Request, Response } from "express";
import { borrowSchema } from "../dtos/rentalDtos";
import { RentalService } from "../services/RentalService";
import { ApiError } from "../errors/ApiError";

export class RentalController {
  constructor(private readonly service: RentalService = new RentalService()) {}

  // User requests to borrow a book (admin must approve)
  request = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) throw new ApiError(401, "Unauthenticated");
    const input = borrowSchema.parse(req.body);
    const rental = await this.service.requestRental(
      req.user.userId,
      input.bookId,
      input.durationMinutes
    );
    res.status(201).json(rental);
  };

  // Backwards-compatible name (older route: POST /rentals/borrow)
  borrow = this.request;

  myRentals = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) throw new ApiError(401, "Unauthenticated");
    const rentals = await this.service.myRentals(req.user.userId);
    res.json(rentals);
  };

  myRequests = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) throw new ApiError(401, "Unauthenticated");
    const rentals = await this.service.myRequests(req.user.userId);
    res.json(rentals);
  };

  listAll = async (_req: Request, res: Response): Promise<void> => {
    const rentals = await this.service.listAll();
    res.json(rentals);
  };

  approve = async (req: Request, res: Response): Promise<void> => {
    const rental = await this.service.approveRental(req.params.id);
    res.json(rental);
  };

  reject = async (req: Request, res: Response): Promise<void> => {
    const rental = await this.service.rejectRental(req.params.id);
    res.json(rental);
  };

  returnRental = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) throw new ApiError(401, "Unauthenticated");
    const rental = await this.service.returnRental(req.params.id, {
      userId: req.user.userId,
      role: req.user.role,
    });
    res.json(rental);
  };

  getContent = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) throw new ApiError(401, "Unauthenticated");
    const result = await this.service.getRentalContent(req.params.id, {
      userId: req.user.userId,
      role: req.user.role,
    });
    res.json(result);
  };
}
