import { AppDataSource } from "../config/data-source";
import { ApiError } from "../errors/ApiError";
import { User } from "../entities/User";
import { UserRole } from "../entities/enums";
import type { UserCreateInput, UserResetPasswordInput } from "../dtos/userDtos";
import { passwordHasher } from "../utils/password";

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: Date;
}

export class UserService {
  private repo = AppDataSource.getRepository(User);

  async list(): Promise<PublicUser[]> {
    const users = await this.repo.find({ order: { createdAt: "DESC" } });
    return users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      createdAt: u.createdAt,
    }));
  }

  async create(input: UserCreateInput): Promise<PublicUser> {
    const existing = await this.repo.findOne({ where: { email: input.email } });
    if (existing) throw new ApiError(409, "Email already exists");

    const user = this.repo.create({
      name: input.name,
      email: input.email,
      role: input.role ?? UserRole.USER,
      passwordHash: await passwordHasher.hash(input.password),
    });

    const saved = await this.repo.save(user);
    return {
      id: saved.id,
      name: saved.name,
      email: saved.email,
      role: saved.role,
      createdAt: saved.createdAt,
    };
  }

  async resetPassword(
    userId: string,
    input: UserResetPasswordInput
  ): Promise<PublicUser> {
    const user = await this.repo.findOne({ where: { id: userId } });
    if (!user) throw new ApiError(404, "User not found");

    user.passwordHash = await passwordHasher.hash(input.password);
    const saved = await this.repo.save(user);

    return {
      id: saved.id,
      name: saved.name,
      email: saved.email,
      role: saved.role,
      createdAt: saved.createdAt,
    };
  }
}
