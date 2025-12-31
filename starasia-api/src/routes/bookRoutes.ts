import { Router } from "express";
import { BookController } from "../controllers/BookController";
import { asyncHandler } from "../utils/asyncHandler";
import {
  authenticateToken,
  authorizeRole,
} from "../middlewares/authMiddleware";
import { UserRole } from "../entities/enums";

export const bookRoutes = Router();
const controller = new BookController();

// Public read-only endpoints for landing page / catalog
bookRoutes.get("/", asyncHandler(controller.list));

// Admin-only: fetch book content (content is not exposed in public endpoints)
bookRoutes.get(
  "/:id/content",
  authenticateToken,
  authorizeRole([UserRole.ADMIN]),
  asyncHandler(controller.getContent)
);
bookRoutes.get("/:id", asyncHandler(controller.getById));

bookRoutes.post(
  "/",
  authenticateToken,
  authorizeRole([UserRole.ADMIN]),
  asyncHandler(controller.create)
);
bookRoutes.put(
  "/:id",
  authenticateToken,
  authorizeRole([UserRole.ADMIN]),
  asyncHandler(controller.update)
);
bookRoutes.delete(
  "/:id",
  authenticateToken,
  authorizeRole([UserRole.ADMIN]),
  asyncHandler(controller.remove)
);
