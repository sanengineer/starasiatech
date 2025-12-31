import { z } from "zod";

// Safety cap to prevent absurd rental lengths and integer overflow.
// 10 years in minutes (approx): 10 * 365 * 24 * 60
const MAX_DURATION_MINUTES = 10 * 365 * 24 * 60;

export const borrowSchema = z.object({
  bookId: z.string().uuid(),
  durationMinutes: z
    .number()
    .min(30)
    .max(MAX_DURATION_MINUTES)
    .transform((v) => Math.round(v))
    .refine((v) => Number.isInteger(v), "durationMinutes must be an integer")
    .optional()
    .default(7 * 24 * 60),
});

export type BorrowInput = z.infer<typeof borrowSchema>;
