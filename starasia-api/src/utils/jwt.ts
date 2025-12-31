import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { UserRole } from "../entities/enums";

export interface AuthTokenPayload {
  userId: string;
  role: UserRole;
}

export interface JwtService {
  sign(payload: AuthTokenPayload): string;
  verify(token: string): AuthTokenPayload;
}

export const jwtService: JwtService = {
  sign(payload) {
    return jwt.sign(payload, env.JWT_SECRET, { expiresIn: "7d" });
  },
  verify(token) {
    return jwt.verify(token, env.JWT_SECRET) as AuthTokenPayload;
  },
};
