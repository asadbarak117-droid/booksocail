import bcrypt from "bcrypt";
import {
  createHash,
  randomBytes,
  randomUUID,
  timingSafeEqual,
} from "node:crypto";
import jwt from "jsonwebtoken";
import type { Prisma, User } from "@prisma/client";

import { env } from "../config/env.js";
import { prisma } from "../lib/prisma.js";
import { AppError } from "../utils/app-error.js";

export const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  bio: true,
  createdAt: true,
  updatedAt: true,
} as const;

export type PublicUser = Pick<
  User,
  "id" | "name" | "email" | "bio" | "createdAt" | "updatedAt"
>;

type SessionCredentials = {
  accessToken: string;
  refreshCookie: string;
  cookieMaxAgeMs: number;
};

function hashRefreshSecret(secret: string): string {
  return createHash("sha256").update(secret).digest("hex");
}

function createRefreshSecret(): string {
  return randomBytes(32).toString("base64url");
}

function createAccessToken(userId: string, sessionId: string): string {
  return jwt.sign({ sub: userId, sid: sessionId }, env.JWT_SECRET, {
    algorithm: "HS256",
    expiresIn: env.ACCESS_TOKEN_TTL_SECONDS,
  });
}

function safeHashEquals(
  receivedHash: string,
  storedHash: string | null,
): boolean {
  if (!storedHash || receivedHash.length !== storedHash.length) {
    return false;
  }

  return timingSafeEqual(
    Buffer.from(receivedHash, "utf8"),
    Buffer.from(storedHash, "utf8"),
  );
}

async function createSession(
  transaction: Prisma.TransactionClient,
  userId: string,
  now = new Date(),
): Promise<SessionCredentials> {
  const id = randomUUID();
  const secret = createRefreshSecret();

  const absoluteExpiresAt = new Date(
    now.getTime() + env.SESSION_MAX_DAYS * 24 * 60 * 60 * 1000,
  );

  const expiresAt = new Date(
    Math.min(
      now.getTime() + env.SESSION_IDLE_DAYS * 24 * 60 * 60 * 1000,
      absoluteExpiresAt.getTime(),
    ),
  );

  await transaction.authSession.create({
    data: {
      id,
      userId,
      refreshTokenHash: hashRefreshSecret(secret),
      expiresAt,
      absoluteExpiresAt,
      lastUsedAt: now,
    },
  });

  return {
    accessToken: createAccessToken(userId, id),
    refreshCookie: `${id}.${secret}`,
    cookieMaxAgeMs: expiresAt.getTime() - now.getTime(),
  };
}

async function clearStaleSessions(
  transaction: Prisma.TransactionClient,
  userId: string,
  now: Date,
): Promise<void> {
  await transaction.authSession.deleteMany({
    where: {
      userId,
      OR: [
        { revokedAt: { not: null } },
        { expiresAt: { lte: now } },
        { absoluteExpiresAt: { lte: now } },
      ],
    },
  });
}

export async function registerUser(input: {
  name: string;
  email: string;
  password: string;
}) {
  const email = input.email.toLowerCase();
  const passwordHash = await bcrypt.hash(input.password, 12);

  return prisma.$transaction(async (transaction) => {
    const user = await transaction.user.create({
      data: {
        name: input.name,
        email,
        passwordHash,
      },
      select: publicUserSelect,
    });

    const now = new Date();
    const session = await createSession(transaction, user.id, now);

    return {
      user,
      ...session,
    };
  });
}

export async function loginUser(input: { email: string; password: string }) {
  const user = await prisma.user.findUnique({
    where: {
      email: input.email.toLowerCase(),
    },
  });

  const valid = await bcrypt.compare(
    input.password,
    user?.passwordHash ??
      "$2b$12$C6UzMDM.H6dfI/f/IKcEe.5g7yYJ.VGZ6Q/GdgrW0x5bgf5x7Z5Je",
  );

  if (!user || !valid || user.isDisabled) {
    throw new AppError(401, "Invalid email or password");
  }

  const safeUser: PublicUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    bio: user.bio,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };

  const now = new Date();

  const session = await prisma.$transaction(async (transaction) => {
    await clearStaleSessions(transaction, user.id, now);

    return createSession(transaction, user.id, now);
  });

  return {
    user: safeUser,
    ...session,
  };
}

export async function refreshUserSession(refreshCookie: string) {
  const separator = refreshCookie.indexOf(".");

  if (separator < 1 || separator === refreshCookie.length - 1) {
    throw new AppError(401, "Session is invalid or expired");
  }

  const sessionId = refreshCookie.slice(0, separator);
  const secret = refreshCookie.slice(separator + 1);

  if (
    !/^[0-9a-f-]{36}$/i.test(sessionId) ||
    !/^[A-Za-z0-9_-]{40,50}$/.test(secret)
  ) {
    throw new AppError(401, "Session is invalid or expired");
  }

  const session = await prisma.authSession.findUnique({
    where: {
      id: sessionId,
    },
    select: {
      id: true,
      userId: true,
      refreshTokenHash: true,
      expiresAt: true,
      absoluteExpiresAt: true,
      revokedAt: true,
      user: {
        select: {
          isDisabled: true,
        },
      },
    },
  });

  if (!session || !session.refreshTokenHash) {
    throw new AppError(401, "Session is invalid or expired");
  }

  const receivedHash = hashRefreshSecret(secret);
  const storedHash = session.refreshTokenHash;

  if (!safeHashEquals(receivedHash, storedHash)) {
    throw new AppError(401, "Session is invalid or expired");
  }

  const now = new Date();
  const absoluteExpiry = session.absoluteExpiresAt?.getTime() ?? 0;

  if (
    session.revokedAt ||
    session.user.isDisabled ||
    session.expiresAt.getTime() <= now.getTime() ||
    absoluteExpiry <= now.getTime()
  ) {
    if (session.user.isDisabled && !session.revokedAt) {
      await prisma.authSession.updateMany({
        where: {
          id: session.id,
          revokedAt: null,
        },
        data: {
          revokedAt: now,
        },
      });
    }

    throw new AppError(401, "Session is invalid or expired");
  }

  // Generate a new refresh secret.
  const newSecret = createRefreshSecret();
  const newRefreshTokenHash = hashRefreshSecret(newSecret);

  const expiresAt = new Date(
    Math.min(
      now.getTime() + env.SESSION_IDLE_DAYS * 24 * 60 * 60 * 1000,
      absoluteExpiry,
    ),
  );

  // Atomically replace the old refresh token hash.
  const refreshed = await prisma.authSession.updateMany({
    where: {
      id: session.id,
      refreshTokenHash: storedHash,
      revokedAt: null,
      expiresAt: {
        gt: now,
      },
      absoluteExpiresAt: {
        gt: now,
      },
    },
    data: {
      refreshTokenHash: newRefreshTokenHash,
      lastUsedAt: now,
      expiresAt,
    },
  });

  if (refreshed.count !== 1) {
    throw new AppError(401, "Session is invalid or expired");
  }

  return {
    accessToken: createAccessToken(session.userId, session.id),
    refreshCookie: `${session.id}.${newSecret}`,
    cookieMaxAgeMs: expiresAt.getTime() - now.getTime(),
  } satisfies SessionCredentials;
}

export async function changeUserPassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  const user = await prisma.user.findUnique({
    where: {
      id: userId,
    },
  });

  if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw new AppError(400, "Current password is incorrect");
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);

  const now = new Date();

  await prisma.$transaction([
    prisma.user.update({
      where: {
        id: userId,
      },
      data: {
        passwordHash,
      },
    }),

    prisma.authSession.updateMany({
      where: {
        userId,
        revokedAt: null,
      },
      data: {
        revokedAt: now,
      },
    }),
  ]);
}

export async function endUserSession(
  userId: string,
  sessionId: string,
): Promise<void> {
  await prisma.authSession.updateMany({
    where: {
      id: sessionId,
      userId,
      revokedAt: null,
    },
    data: {
      revokedAt: new Date(),
    },
  });
}
