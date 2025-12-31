import { Router } from "express";
import { RentalController } from "../controllers/RentalController";
import { asyncHandler } from "../utils/asyncHandler";
import {
  authenticateToken,
  authorizeRole,
} from "../middlewares/authMiddleware";
import { UserRole } from "../entities/enums";

export const rentalRoutes = Router();
const controller = new RentalController();

rentalRoutes.post(
  "/request",
  authenticateToken,
  asyncHandler(controller.request)
);
// Backwards-compatible alias
rentalRoutes.post(
  "/borrow",
  authenticateToken,
  asyncHandler(controller.borrow)
);
rentalRoutes.get("/my", authenticateToken, asyncHandler(controller.myRentals));

rentalRoutes.get(
  "/my/requests",
  authenticateToken,
  asyncHandler(controller.myRequests)
);

rentalRoutes.get(
  "/:id/content",
  authenticateToken,
  asyncHandler(controller.getContent)
);

rentalRoutes.get(
  "/",
  authenticateToken,
  authorizeRole([UserRole.ADMIN]),
  asyncHandler(controller.listAll)
);

rentalRoutes.post(
  "/approve/:id",
  authenticateToken,
  authorizeRole([UserRole.ADMIN]),
  asyncHandler(controller.approve)
);

rentalRoutes.post(
  "/reject/:id",
  authenticateToken,
  authorizeRole([UserRole.ADMIN]),
  asyncHandler(controller.reject)
);
rentalRoutes.post(
  "/return/:id",
  authenticateToken,
  asyncHandler(controller.returnRental)
);
