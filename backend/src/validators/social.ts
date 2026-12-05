import { z } from 'zod';

export const bookIdParamsSchema = z.object({ bookId: z.string().min(1).max(30) });
export const roomIdParamsSchema = z.object({ roomId: z.string().min(1).max(30) });
export const messageIdParamsSchema = z.object({ messageId: z.string().min(1).max(30) });
export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});
export const ratingSchema = z.object({ value: z.number().int().min(1).max(5) }).strict();
export const messageSchema = z.object({ content: z.string().trim().min(1).max(4_000) }).strict();
