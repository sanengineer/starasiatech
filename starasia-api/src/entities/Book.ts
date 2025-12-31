import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { Rental } from "./Rental";

@Entity({ name: "books" })
export class Book {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Index()
  @Column({ type: "varchar", length: 200 })
  title!: string;

  @Index()
  @Column({ type: "varchar", length: 160 })
  author!: string;

  @Column({ type: "varchar", length: 80 })
  category!: string;

  @Column({ type: "int", default: 0 })
  stock!: number;

  @Column({ type: "text", default: "", select: false })
  content!: string;

  @OneToMany(() => Rental, (r) => r.book)
  rentals!: Rental[];

  @CreateDateColumn({ type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt!: Date;
}
