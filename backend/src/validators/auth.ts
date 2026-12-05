import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(191),
  password: z.string().min(10).max(72),
}).strict();

export const loginSchema = z.object({
  email: z.string().trim().email().max(191),
  password: z.string().min(1).max(72),
}).strict();

export const updateProfileSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  bio: z.string().trim().max(500).nullable().optional(),
}).strict().refine((value) => Object.keys(value).length > 0, 'At least one profile field is required');

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(72),
  newPassword: z.string().min(10).max(72),
}).strict();
