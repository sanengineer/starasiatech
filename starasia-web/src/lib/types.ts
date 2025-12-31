export type UserRole = "ADMIN" | "USER";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  category: string;
  stock: number;
  content?: string;
  createdAt: string;
  updatedAt: string;
}

export type RentalStatus =
  | "REQUESTED"
  | "BORROWED"
  | "REJECTED"
  | "RETURNED"
  | "OVERDUE";

export interface Rental {
  id: string;
  userId: string;
  bookId: string;
  status: RentalStatus;
  borrowedAt: string;
  requestedDurationMinutes?: number;
  dueAt: string | null;
  returnedAt: string | null;
  book?: Book;
  user?: AuthUser;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}
