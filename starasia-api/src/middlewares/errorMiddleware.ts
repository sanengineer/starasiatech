import type { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { ApiError } from "../errors/ApiError";

export function errorMiddleware(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof ApiError) {
    res
      .status(err.statusCode)
      .json({ message: err.message, details: err.details });
    return;
  }

  if (err instanceof ZodError) {
    res
      .status(400)
      .json({ message: "Validation error", details: err.flatten() });
    return;
  }

  // eslint-disable-next-line no-console
  console.error(err);
  res.status(500).json({ message: "Internal server error" });
}
