import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.string().url().refine((value) => value.startsWith('mysql://'), 'must be a MySQL connection URL'),
  JWT_SECRET: z.string().min(32, 'must contain at least 32 characters'),
  CLIENT_URL: z.string().url().default('http://localhost:5173'),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  const invalidFields = [...new Set(parsed.error.issues.map((issue) => String(issue.path[0] ?? 'environment')))].join(', ');
  throw new Error(`Invalid environment configuration for: ${invalidFields}`);
}

export const env = parsed.data;
