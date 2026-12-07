import 'dotenv/config';
import { z } from 'zod';

const clientOriginsDefault = process.env.CLIENT_URLS ?? process.env.CLIENT_URL ?? 'http://localhost:5173,http://localhost:5174';
const clientOriginsSchema = z.string()
  .transform((value) => value.split(',').map((origin) => origin.trim()).filter(Boolean))
  .refine((origins) => origins.length > 0 && origins.every((origin) => {
    try { return new URL(origin).origin === origin; }
    catch { return false; }
  }), 'must be a comma-separated list of exact origins');
const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.string().url().refine((value) => value.startsWith('mysql://'), 'must be a MySQL connection URL'),
  JWT_SECRET: z.string().min(32, 'must contain at least 32 characters'),
  CLIENT_URLS: z.string().optional(),
  ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().int().min(60).max(3600).default(900),
  SESSION_IDLE_DAYS: z.coerce.number().int().min(1).max(365).default(30),
  SESSION_MAX_DAYS: z.coerce.number().int().min(1).max(730).default(90),
  SESSION_COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).default(process.env.NODE_ENV === 'production' ? 'none' : 'lax'),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  const invalidFields = [...new Set(parsed.error.issues.map((issue) => String(issue.path[0] ?? 'environment')))].join(', ');
  throw new Error(`Invalid environment configuration for: ${invalidFields}`);
}

if (parsed.data.SESSION_MAX_DAYS < parsed.data.SESSION_IDLE_DAYS) {
  throw new Error('Invalid environment configuration: SESSION_MAX_DAYS must be at least SESSION_IDLE_DAYS');
}

const clientOrigins = clientOriginsSchema.safeParse(parsed.data.CLIENT_URLS ?? clientOriginsDefault);
if (!clientOrigins.success) throw new Error('Invalid environment configuration for: CLIENT_URLS');

export const env = { ...parsed.data, CLIENT_URLS: clientOrigins.data };


