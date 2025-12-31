import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { RentalStatus } from "./enums";
import { User } from "./User";
import { Book } from "./Book";

@Entity({ name: "rentals" })
export class Rental {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Index()
  @ManyToOne(() => User, (u) => u.rentals, { onDelete: "CASCADE" })
  @JoinColumn({ name: "userId" })
  user!: User;

  @Column({ type: "uuid" })
  userId!: string;

  @Index()
  @ManyToOne(() => Book, (b) => b.rentals, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "bookId" })
  book!: Book;

  @Column({ type: "uuid" })
  bookId!: string;

  @Column({ type: "enum", enum: RentalStatus, default: RentalStatus.REQUESTED })
  status!: RentalStatus;

  @Column({ type: "timestamptz" })
  borrowedAt!: Date;

  @Column({ type: "int", default: 10080 })
  requestedDurationMinutes!: number;

  @Column({ type: "timestamptz", nullable: true })
  dueAt!: Date | null;

  @Column({ type: "timestamptz", nullable: true })
  returnedAt!: Date | null;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt!: Date;
}
