import type { UserRole } from '@prisma/client';
import type { RequestHandler } from 'express';
import { AppError } from '../utils/app-error.js';

export function requireRole(...roles: UserRole[]): RequestHandler {
  return (request, _response, next) => {
    if (!request.auth) return next(new AppError(401, 'Authentication required'));
    if (!roles.includes(request.auth.role)) return next(new AppError(403, 'You are not allowed to perform this action'));
    return next();
  };
}
