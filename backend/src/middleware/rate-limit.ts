import { createHmac } from 'node:crypto';
import type { RequestHandler } from 'express';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/app-error.js';

let requestsSinceCleanup = 0;

export function rateLimit(options: { limit: number; windowMs: number }): RequestHandler {
  return async (request, response, _next) => {
    const now = Date.now();
    const window = Math.floor(now / options.windowMs);
    const expiresAt = new Date((window + 1) * options.windowMs);
    const bucketIdentity = `${request.baseUrl}:${request.path}:${request.ip}:${window}`;
    const key = createHmac('sha256', env.JWT_SECRET).update(bucketIdentity).digest('hex');
    const bucket = await prisma.rateLimitBucket.upsert({
      where: { key },
      create: { key, count: 1, resetAt: expiresAt },
      update: { count: { increment: 1 } },
      select: { count: true, resetAt: true },
    });

    requestsSinceCleanup += 1;
    if (requestsSinceCleanup >= 100) {
      requestsSinceCleanup = 0;
      void prisma.rateLimitBucket.deleteMany({ where: { resetAt: { lte: new Date() } } })
        .catch((error: unknown) => console.error('Rate-limit bucket cleanup failed', error));
    }

    if (bucket.count > options.limit) {
      response.setHeader('Retry-After', String(Math.max(1, Math.ceil((bucket.resetAt.getTime() - now) / 1000))));
      return _next(new AppError(429, 'Too many requests. Please try again later.'));
    }
    return _next();
  };
}
