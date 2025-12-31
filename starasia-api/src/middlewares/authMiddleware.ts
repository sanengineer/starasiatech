import type { Request, Response, NextFunction } from "express";
import { ApiError } from "../errors/ApiError";
import { jwtService } from "../utils/jwt";
import { UserRole } from "../entities/enums";

export function authenticateToken(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  const header = req.header("Authorization");
  if (!header) return next(new ApiError(401, "Missing Authorization header"));

  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token)
    return next(new ApiError(401, "Invalid Authorization header"));

  try {
    const payload = jwtService.verify(token);
    req.user = payload;
    return next();
  } catch {
    return next(new ApiError(401, "Invalid or expired token"));
  }
}

export function authorizeRole(roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) return next(new ApiError(401, "Unauthenticated"));
    if (!roles.includes(req.user.role))
      return next(new ApiError(403, "Forbidden"));
    next();
  };
}
