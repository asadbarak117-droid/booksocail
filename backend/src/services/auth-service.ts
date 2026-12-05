import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import type { User } from '@prisma/client';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/app-error.js';

export const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  bio: true,
  createdAt: true,
  updatedAt: true,
} as const;

export type PublicUser = Pick<User, 'id' | 'name' | 'email' | 'bio' | 'createdAt' | 'updatedAt'>;

function createToken(userId: string) {
  const tokenId = randomUUID();
  const token = jwt.sign({ sub: userId, jti: tokenId }, env.JWT_SECRET, { expiresIn: '1h' });
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
  return { token, tokenId, expiresAt };
}

export async function registerUser(input: { name: string; email: string; password: string }) {
  const email = input.email.toLowerCase();
  const passwordHash = await bcrypt.hash(input.password, 12);
  return prisma.$transaction(async (transaction) => {
    const user = await transaction.user.create({
      data: { name: input.name, email, passwordHash },
      select: publicUserSelect,
    });
    const auth = createToken(user.id);
    await transaction.authSession.create({ data: { id: auth.tokenId, userId: user.id, expiresAt: auth.expiresAt } });
    return { user, token: auth.token };
  });
}

export async function loginUser(input: { email: string; password: string }) {
  const user = await prisma.user.findUnique({ where: { email: input.email.toLowerCase() } });
  const valid = await bcrypt.compare(input.password, user?.passwordHash ?? '$2b$12$C6UzMDM.H6dfI/f/IKcEe.5g7yYJ.VGZ6Q/GdgrW0x5bgf5x7Z5Je');
  if (!user || !valid) throw new AppError(401, 'Invalid email or password');
  const safeUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    bio: user.bio,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
  const auth = createToken(user.id);
  await prisma.$transaction([
    prisma.authSession.deleteMany({ where: { expiresAt: { lte: new Date() } } }),
    prisma.authSession.create({ data: { id: auth.tokenId, userId: user.id, expiresAt: auth.expiresAt } }),
  ]);
  return { user: safeUser, token: auth.token };
}

export async function changeUserPassword(userId: string, currentPassword: string, newPassword: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw new AppError(400, 'Current password is incorrect');
  }
  const passwordHash = await bcrypt.hash(newPassword, 12);
  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { passwordHash } }),
    prisma.authSession.deleteMany({ where: { userId } }),
  ]);
}

export async function endUserSession(userId: string, tokenId: string) {
  await prisma.authSession.deleteMany({ where: { id: tokenId, userId } });
}
