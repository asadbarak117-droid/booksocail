import type { RequestHandler } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";

import { env } from "../config/env.js";
import { prisma } from "../lib/prisma.js";
import { AppError } from "../utils/app-error.js";

const unauthorized = () =>
  new AppError(401, "Invalid or expired authentication token");

export const authenticate: RequestHandler = async (
  request,
  _response,
  next,
) => {
  // Read Authorization header
  const header = request.header("authorization");

  const match = header?.match(/^Bearer\s+([\w-]+\.[\w-]+\.[\w-]+)$/i);

  if (!match) {
    return next(new AppError(401, "Authentication required"));
  }

  const token = match[1];

  // Validate token existence
  if (!token) {
    return next(new AppError(401, "Authentication required"));
  }

  // Verify JWT
  let payload: JwtPayload;

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);

    if (typeof decoded !== "object" || decoded === null) {
      return next(unauthorized());
    }

    payload = decoded;
  } catch {
    return next(unauthorized());
  }

  // Validate required JWT claims
  if (
    typeof payload.sub !== "string" ||
    payload.sub.length === 0 ||
    typeof payload.sid !== "string" ||
    payload.sid.length === 0 ||
    typeof payload.exp !== "number" ||
    !Number.isFinite(payload.exp)
  ) {
    return next(unauthorized());
  }

  // Verify database session
  try {
    const session = await prisma.authSession.findUnique({
      where: {
        id: payload.sid,
      },
      select: {
        userId: true,
        expiresAt: true,
        absoluteExpiresAt: true,
        revokedAt: true,
        user: {
          select: {
            role: true,
            isDisabled: true,
          },
        },
      },
    });

    const now = Date.now();

    // Validate session and user status
    if (
      !session ||
      session.userId !== payload.sub ||
      session.revokedAt !== null ||
      session.user.isDisabled ||
      session.expiresAt.getTime() <= now ||
      !session.absoluteExpiresAt ||
      session.absoluteExpiresAt.getTime() <= now
    ) {
      return next(unauthorized());
    }

    // Attach authenticated user information
    request.auth = {
      userId: payload.sub,
      sessionId: payload.sid,
      role: session.user.role,
    };

    return next();
  } catch (error) {
    // Forward database errors to the global error handler
    return next(error);
  }
};
