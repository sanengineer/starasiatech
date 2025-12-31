import { z } from "zod";
import { UserRole } from "../entities/enums";

export const userCreateSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email().max(160),
  password: z.string().min(6).max(100),
  role: z.nativeEnum(UserRole).optional(),
});

export type UserCreateInput = z.infer<typeof userCreateSchema>;

export const userResetPasswordSchema = z.object({
  password: z.string().min(6).max(100),
});

export type UserResetPasswordInput = z.infer<typeof userResetPasswordSchema>;
