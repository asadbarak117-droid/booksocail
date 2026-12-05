import { z } from 'zod';

const optionalUrl = z.string().url().max(2048).nullable().optional();

export const createBookSchema = z.object({
  title: z.string().trim().min(1).max(255),
  author: z.string().trim().min(1).max(160),
  publisher: z.string().trim().max(160).nullable().optional(),
  publishedYear: z.number().int().min(0).max(2200).nullable().optional(),
  category: z.string().trim().min(1).max(80),
  language: z.string().trim().min(1).max(80).optional(),
  description: z.string().trim().min(1).max(20_000),
  coverUrl: optionalUrl,
}).strict();

export const updateBookSchema = z.object({
  title: z.string().trim().min(1).max(255).optional(),
  author: z.string().trim().min(1).max(160).optional(),
  publisher: z.string().trim().max(160).nullable().optional(),
  publishedYear: z.number().int().min(0).max(2200).nullable().optional(),
  category: z.string().trim().min(1).max(80).optional(),
  language: z.string().trim().min(1).max(80).optional(),
  description: z.string().trim().min(1).max(20_000).optional(),
  coverUrl: optionalUrl,
}).strict().refine((value) => Object.keys(value).length > 0, 'At least one book field is required');

export const listBooksQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  category: z.string().trim().max(80).optional(),
  language: z.string().trim().max(80).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const idParamsSchema = z.object({ bookId: z.string().min(1).max(30) });
export const userIdParamsSchema = z.object({ userId: z.string().min(1).max(30) });
