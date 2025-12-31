import { AppDataSource } from "../config/data-source";
import { User } from "../entities/User";
import { Book } from "../entities/Book";
import { Rental } from "../entities/Rental";
import { RentalStatus, UserRole } from "../entities/enums";
import bcrypt from "bcryptjs";

interface SeedUser {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

interface SeedBook {
  title: string;
  author: string;
  category: string;
  stock: number;
  content: string;
}

async function seedUsers(): Promise<{ admin: User; user: User }> {
  const userRepo = AppDataSource.getRepository(User);

  const seeds: SeedUser[] = [
    {
      name: "Admin",
      email: "admin@starasia.local",
      password: "Admin123!",
      role: UserRole.ADMIN,
    },
    {
      name: "User",
      email: "user@starasia.local",
      password: "User123!",
      role: UserRole.USER,
    },
  ];

  const created: Record<string, User> = {};

  for (const s of seeds) {
    const existing = await userRepo.findOne({ where: { email: s.email } });
    if (existing) {
      created[s.email] = existing;
      continue;
    }

    const u = userRepo.create({
      name: s.name,
      email: s.email,
      role: s.role,
      passwordHash: await bcrypt.hash(s.password, 10),
    });
    created[s.email] = await userRepo.save(u);
  }

  return {
    admin: created["admin@starasia.local"],
    user: created["user@starasia.local"],
  };
}

async function seedBooks(): Promise<Book[]> {
  const bookRepo = AppDataSource.getRepository(Book);

  const books: SeedBook[] = [
    {
      title: "Clean Code",
      author: "Robert C. Martin",
      category: "Programming",
      stock: 3,
      content:
        "Clean Code (sample content)\n\nBab 1: Clean Code\n- Nama yang bermakna\n- Fungsi kecil\n- Komentar seperlunya\n",
    },
    {
      title: "The Pragmatic Programmer",
      author: "Andrew Hunt",
      category: "Programming",
      stock: 2,
      content:
        "The Pragmatic Programmer (sample content)\n\nTopik:\n- DRY\n- Orthogonality\n- Tracer bullets\n",
    },
    {
      title: "Atomic Habits",
      author: "James Clear",
      category: "Self Development",
      stock: 5,
      content:
        "Atomic Habits (sample content)\n\nRingkasan:\n- 1% better every day\n- Fokus pada sistem\n",
    },
    {
      title: "Sapiens",
      author: "Yuval Noah Harari",
      category: "History",
      stock: 4,
      content:
        "Sapiens (sample content)\n\nCatatan: konten ini hanya contoh untuk demo akses berdasarkan durasi sewa.",
    },
    {
      title: "Dune",
      author: "Frank Herbert",
      category: "Fiction",
      stock: 2,
      content:
        "Dune (sample content)\n\nPembuka: ...\n\n(Contoh konten pendek untuk demo)",
    },
  ];

  const result: Book[] = [];

  for (const b of books) {
    const existing = await bookRepo.findOne({
      where: { title: b.title, author: b.author },
    });
    if (existing) {
      // content is select:false in the entity; ensure DB value is populated.
      await bookRepo.update({ id: existing.id }, { content: b.content ?? "" });
      result.push(existing);
      continue;
    }

    const created = await bookRepo.save(bookRepo.create(b));
    result.push(created);
  }

  return result;
}

async function seedOneRental(user: User, book: Book): Promise<void> {
  const rentalRepo = AppDataSource.getRepository(Rental);
  const bookRepo = AppDataSource.getRepository(Book);

  const already = await rentalRepo.findOne({
    where: { userId: user.id, bookId: book.id, status: RentalStatus.BORROWED },
  });
  if (already) return;

  if (book.stock <= 0) return;

  const borrowedAt = new Date();
  const dueAt = new Date(borrowedAt.getTime() + 7 * 24 * 60 * 60 * 1000);

  await AppDataSource.transaction(async (trx) => {
    await trx
      .getRepository(Book)
      .update({ id: book.id }, { stock: () => "stock - 1" });

    const rental = trx.getRepository(Rental).create({
      userId: user.id,
      bookId: book.id,
      status: RentalStatus.BORROWED,
      borrowedAt,
      dueAt,
      returnedAt: null,
    });
    await trx.getRepository(Rental).save(rental);
  });

  // refresh local entity (optional)
  await bookRepo.findOne({ where: { id: book.id } });
}

async function main(): Promise<void> {
  await AppDataSource.initialize();

  const { user } = await seedUsers();
  const books = await seedBooks();

  await seedOneRental(user, books[0]);

  // eslint-disable-next-line no-console
  console.log("[seed] done");

  await AppDataSource.destroy();
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err);
  process.exit(1);
});
