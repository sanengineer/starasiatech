import type { Request, Response } from "express";
import { bookCreateSchema, bookUpdateSchema } from "../dtos/bookDtos";
import { BookService } from "../services/BookService";

export class BookController {
  constructor(private readonly service: BookService = new BookService()) {}

  list = async (_req: Request, res: Response): Promise<void> => {
    const books = await this.service.list();
    res.json(books);
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    const book = await this.service.getById(req.params.id);
    res.json(book);
  };

  getContent = async (req: Request, res: Response): Promise<void> => {
    const result = await this.service.getContentById(req.params.id);
    res.json(result);
  };

  create = async (req: Request, res: Response): Promise<void> => {
    const input = bookCreateSchema.parse(req.body);
    const book = await this.service.create(input);
    res.status(201).json(book);
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const input = bookUpdateSchema.parse(req.body);
    const book = await this.service.update(req.params.id, input);
    res.json(book);
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    await this.service.remove(req.params.id);
    res.status(204).send();
  };
}
