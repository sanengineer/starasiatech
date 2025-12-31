import { AppDataSource } from "../config/data-source";
import { ApiError } from "../errors/ApiError";
import { User } from "../entities/User";
import { UserRole } from "../entities/enums";
import type { LoginInput, RegisterInput } from "../dtos/authDtos";
import { passwordHasher } from "../utils/password";
import { jwtService } from "../utils/jwt";

export interface AuthResponse {
  token: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
  };
}

export class AuthService {
  private userRepo = AppDataSource.getRepository(User);

  async register(input: RegisterInput): Promise<AuthResponse> {
    const existing = await this.userRepo.findOne({
      where: { email: input.email },
    });
    if (existing) throw new ApiError(409, "Email already registered");

    const user = this.userRepo.create({
      name: input.name,
      email: input.email,
      role: UserRole.USER,
      passwordHash: await passwordHasher.hash(input.password),
    });

    const saved = await this.userRepo.save(user);
    const token = jwtService.sign({ userId: saved.id, role: saved.role });

    return {
      token,
      user: {
        id: saved.id,
        name: saved.name,
        email: saved.email,
        role: saved.role,
      },
    };
  }

  async login(input: LoginInput): Promise<AuthResponse> {
    const user = await this.userRepo.findOne({ where: { email: input.email } });
    if (!user) throw new ApiError(401, "Invalid credentials");

    const ok = await passwordHasher.verify(input.password, user.passwordHash);
    if (!ok) throw new ApiError(401, "Invalid credentials");

    const token = jwtService.sign({ userId: user.id, role: user.role });
    return {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  }
}
