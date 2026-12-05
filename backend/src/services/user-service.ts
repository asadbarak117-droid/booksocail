import { prisma } from '../lib/prisma.js';
import { publicUserSelect } from './auth-service.js';

const authenticatedUserSelect = { ...publicUserSelect, role: true } as const;

export async function getUserProfile(userId: string) {
  return prisma.user.findUnique({ where: { id: userId }, select: authenticatedUserSelect });
}

export async function updateUserProfile(userId: string, data: { name?: string; bio?: string | null }) {
  return prisma.user.update({ where: { id: userId }, data, select: authenticatedUserSelect });
}
