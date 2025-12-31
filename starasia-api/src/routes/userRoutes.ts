import { Router } from "express";
import { UserController } from "../controllers/UserController";
import { asyncHandler } from "../utils/asyncHandler";
import {
  authenticateToken,
  authorizeRole,
} from "../middlewares/authMiddleware";
import { UserRole } from "../entities/enums";

export const userRoutes = Router();
const controller = new UserController();

userRoutes.get(
  "/",
  authenticateToken,
  authorizeRole([UserRole.ADMIN]),
  asyncHandler(controller.list)
);
userRoutes.post(
  "/",
  authenticateToken,
  authorizeRole([UserRole.ADMIN]),
  asyncHandler(controller.create)
);

userRoutes.post(
  "/:id/reset-password",
  authenticateToken,
  authorizeRole([UserRole.ADMIN]),
  asyncHandler(controller.resetPassword)
);
