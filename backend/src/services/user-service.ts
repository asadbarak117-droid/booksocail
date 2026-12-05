import { prisma } from '../lib/prisma.js';
import { publicUserSelect } from './auth-service.js';

export async function getUserProfile(userId: string) {
  return prisma.user.findUnique({ where: { id: userId }, select: publicUserSelect });
}

export async function updateUserProfile(userId: string, data: { name?: string; bio?: string | null }) {
  return prisma.user.update({ where: { id: userId }, data, select: publicUserSelect });
}
