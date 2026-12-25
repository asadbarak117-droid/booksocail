import type { RequestHandler } from 'express';
import { AppError } from '../utils/app-error.js';

type Entry = { count: number; resetAt: number };
const clients = new Map<string, Entry>();

export function rateLimit(options: { limit: number; windowMs: number }): RequestHandler {
  return (request, _response, next) => {
    const now = Date.now();
    if (clients.size > 5_000) {
      for (const [key, entry] of clients) if (entry.resetAt <= now) clients.delete(key);
    }
    const key = `${request.baseUrl}:${request.ip}`;
    const entry = clients.get(key);
    if (!entry || entry.resetAt <= now) {
      clients.set(key, { count: 1, resetAt: now + options.windowMs });
      return next();
    }
    entry.count += 1;
    if (entry.count > options.limit) return next(new AppError(429, 'Too many requests. Please try again later.'));
    return next();
  };
}
