import type { RequestHandler } from 'express';
import jwt, { type JwtPayload } from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/app-error.js';

export const authenticate: RequestHandler = async (request, _response, next) => {
  const header = request.header('authorization');
  const match = header?.match(/^Bearer\s+([\w-]+\.[\w-]+\.[\w-]+)$/i);
  if (!match) return next(new AppError(401, 'Authentication required'));

  let payload: JwtPayload;
  try {
    payload = jwt.verify(match[1]!, env.JWT_SECRET) as JwtPayload;
  } catch {
    return next(new AppError(401, 'Invalid or expired authentication token'));
  }

  if (typeof payload.sub !== 'string' || typeof payload.sid !== 'string' || typeof payload.exp !== 'number') {
    return next(new AppError(401, 'Invalid or expired authentication token'));
  }

  const session = await prisma.authSession.findUnique({
    where: { id: payload.sid },
    select: { userId: true, expiresAt: true, absoluteExpiresAt: true, revokedAt: true, user: { select: { role: true, isDisabled: true } } },
  });
  const now = Date.now();
  if (!session || session.userId !== payload.sub || session.revokedAt || session.user.isDisabled || session.expiresAt.getTime() <= now || !session.absoluteExpiresAt || session.absoluteExpiresAt.getTime() <= now) {
    return next(new AppError(401, 'Invalid or expired authentication token'));
  }
  request.auth = { userId: payload.sub, sessionId: payload.sid, role: session.user.role };
  return next();
};
