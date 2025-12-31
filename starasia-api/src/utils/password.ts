import bcrypt from "bcryptjs";

export interface PasswordHasher {
  hash(password: string): Promise<string>;
  verify(password: string, hash: string): Promise<boolean>;
}

export const passwordHasher: PasswordHasher = {
  async hash(password: string) {
    return bcrypt.hash(password, 10);
  },
  async verify(password: string, hash: string) {
    return bcrypt.compare(password, hash);
  },
};
