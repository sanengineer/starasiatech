import "reflect-metadata";
import express, { type Request, type Response } from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";

import { env } from "./config/env";
import { AppDataSource } from "./config/data-source";
import { errorMiddleware } from "./middlewares/errorMiddleware";
import { authRoutes } from "./routes/authRoutes";
import { bookRoutes } from "./routes/bookRoutes";
import { rentalRoutes } from "./routes/rentalRoutes";
import { userRoutes } from "./routes/userRoutes";

async function bootstrap(): Promise<void> {
  await AppDataSource.initialize();

  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: "1mb" }));
  app.use(morgan("dev"));

  app.get("/health", (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.use("/auth", authRoutes);
  app.use("/users", userRoutes);
  app.use("/books", bookRoutes);
  app.use("/rentals", rentalRoutes);

  app.use(errorMiddleware);

  app.listen(env.PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`[api] listening on :${env.PORT}`);
  });
}

bootstrap().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err);
  process.exit(1);
});
