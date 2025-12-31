import { z } from "zod";

export const bookCreateSchema = z.object({
  title: z.string().min(1).max(200),
  author: z.string().min(1).max(160),
  category: z.string().min(1).max(80),
  stock: z.number().int().min(0),
  content: z.string().optional().default(""),
});

export type BookCreateInput = z.infer<typeof bookCreateSchema>;

export const bookUpdateSchema = bookCreateSchema.partial();

export type BookUpdateInput = z.infer<typeof bookUpdateSchema>;
