import type { Request, Response } from "express";
import { userCreateSchema, userResetPasswordSchema } from "../dtos/userDtos";
import { UserService } from "../services/UserService";

export class UserController {
  constructor(private readonly service: UserService = new UserService()) {}

  list = async (_req: Request, res: Response): Promise<void> => {
    const users = await this.service.list();
    res.json(users);
  };

  create = async (req: Request, res: Response): Promise<void> => {
    const input = userCreateSchema.parse(req.body);
    const user = await this.service.create(input);
    res.status(201).json(user);
  };

  resetPassword = async (req: Request, res: Response): Promise<void> => {
    const { id } = req.params;
    const input = userResetPasswordSchema.parse(req.body);
    const user = await this.service.resetPassword(id, input);
    res.json(user);
  };
}
