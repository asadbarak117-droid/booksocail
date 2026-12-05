import type { RequestHandler } from 'express';
import jwt, { type JwtPayload } from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/app-error.js';

export const authenticate: RequestHandler = async (request, _response, next) => {
  const header = request.header('authorization');
  const match = header?.match(/^Bearer\s+([\w-]+\.[\w-]+\.[\w-]+)$/i);
  if (!match) return next(new AppError(401, 'Authentication required'));

  try {
    const payload = jwt.verify(match[1]!, env.JWT_SECRET) as JwtPayload;
    if (typeof payload.sub !== 'string' || typeof payload.jti !== 'string' || typeof payload.exp !== 'number') {
      return next(new AppError(401, 'Invalid or expired authentication token'));
    }
    const session = await prisma.authSession.findUnique({ where: { id: payload.jti }, select: { userId: true, expiresAt: true } });
    if (!session || session.userId !== payload.sub || session.expiresAt.getTime() <= Date.now()) {
      return next(new AppError(401, 'Invalid or expired authentication token'));
    }
    request.auth = { userId: payload.sub, tokenId: payload.jti, expiresAt: payload.exp * 1000 };
    return next();
  } catch {
    return next(new AppError(401, 'Invalid or expired authentication token'));
  }
};
