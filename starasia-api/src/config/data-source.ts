import "reflect-metadata";
import { DataSource } from "typeorm";
import { env } from "./env";
import { User } from "../entities/User";
import { Book } from "../entities/Book";
import { Rental } from "../entities/Rental";

export const AppDataSource = new DataSource({
  type: "postgres",
  host: env.DB_HOST,
  port: env.DB_PORT,
  username: env.DB_USERNAME,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  synchronize: false,
  logging: false,
  entities: [User, Book, Rental],
  migrations: [__dirname + "/../migrations/*.{ts,js}"],
  migrationsRun: false,
});
