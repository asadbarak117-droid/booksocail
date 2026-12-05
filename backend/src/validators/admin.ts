import { z } from 'zod';

export const rightsStatusSchema = z.object({
  rightsStatus: z.enum(['PENDING_REVIEW', 'AUTHORIZED', 'PUBLIC_DOMAIN', 'LICENSED', 'REMOVED']),
}).strict();

export const userStatusSchema = z.object({ disabled: z.boolean() }).strict();
export const adminUserParamsSchema = z.object({ userId: z.string().min(1).max(30) }).strict();

export const reviewQueueQuerySchema = z.object({
  rightsStatus: z.enum(['ALL', 'PENDING_REVIEW', 'AUTHORIZED', 'PUBLIC_DOMAIN', 'LICENSED', 'REMOVED']).default('PENDING_REVIEW'),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const adminUsersQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
