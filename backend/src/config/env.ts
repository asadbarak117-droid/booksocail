import "dotenv/config";
import { z } from "zod";

// Default frontend originsbackend/src/app.ts
const clientOriginsDefault =
  process.env.CLIENT_URLS ??
  process.env.CLIENT_URL ??
  "http://localhost:5173,http://localhost:5174";

// Validate frontend origins
const clientOriginsSchema = z
  .string()
  .transform((value) =>
    value
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean),
  )
  .refine(
    (origins) =>
      origins.length > 0 &&
      origins.every((origin) => {
        try {
          const url = new URL(origin);

          return (
            (url.protocol === "http:" || url.protocol === "https:") &&
            url.origin === origin
          );
        } catch {
          return false;
        }
      }),
    "must be a comma-separated list of exact HTTP or HTTPS origins",
  );

// Environment schema
const envSchema = z
  .object({
    PORT: z.coerce.number().int().positive().default(5000),

    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),

    DATABASE_URL: z
      .string()
      .url()
      .refine(
        (value) => value.startsWith("mysql://"),
        "must be a MySQL connection URL",
      ),

    JWT_SECRET: z.string().min(32, "must contain at least 32 characters"),

    CLIENT_URLS: z.string().optional(),

    ACCESS_TOKEN_TTL_SECONDS: z.coerce
      .number()
      .int()
      .min(60)
      .max(3600)
      .default(900),

    SESSION_IDLE_DAYS: z.coerce.number().int().min(1).max(365).default(30),

    SESSION_MAX_DAYS: z.coerce.number().int().min(1).max(730).default(90),

    SESSION_COOKIE_SAME_SITE: z.enum(["lax", "strict", "none"]).optional(),

    SUPABASE_URL: z.string().url().optional(),

    SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
  })
  .superRefine((value, context) => {
    // Supabase settings must be configured together
    if (
      Boolean(value.SUPABASE_URL) !== Boolean(value.SUPABASE_SERVICE_ROLE_KEY)
    ) {
      context.addIssue({
        code: "custom",
        path: ["SUPABASE_URL"],
        message:
          "SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be configured together",
      });
    }
  });

// Parse environment variables
const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const invalidFields = [
    ...new Set(
      parsed.error.issues.map((issue) =>
        String(issue.path[0] ?? "environment"),
      ),
    ),
  ].join(", ");

  throw new Error(`Invalid environment configuration for: ${invalidFields}`);
}

// Validate session duration
if (parsed.data.SESSION_MAX_DAYS < parsed.data.SESSION_IDLE_DAYS) {
  throw new Error(
    "Invalid environment configuration: SESSION_MAX_DAYS must be at least SESSION_IDLE_DAYS",
  );
}

// Validate frontend origins
const clientOrigins = clientOriginsSchema.safeParse(
  parsed.data.CLIENT_URLS ?? clientOriginsDefault,
);

if (!clientOrigins.success) {
  throw new Error("Invalid environment configuration for: CLIENT_URLS");
}

// Resolve cookie SameSite using validated NODE_ENV
const sessionCookieSameSite =
  parsed.data.SESSION_COOKIE_SAME_SITE ??
  (parsed.data.NODE_ENV === "production" ? "none" : "lax");

// Export validated environment
export const env = {
  ...parsed.data,
  CLIENT_URLS: clientOrigins.data,
  SESSION_COOKIE_SAME_SITE: sessionCookieSameSite,
};
