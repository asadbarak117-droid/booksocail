import { Prisma, type BookRightsStatus } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/app-error.js';
import { publicUserSelect } from './auth-service.js';

export async function getAdminDashboardStats() {
  const [totalUsers, totalBooks, pendingModeration] = await prisma.$transaction([
    prisma.user.count(),
    prisma.book.count(),
    prisma.book.count({ where: { rightsStatus: 'PENDING_REVIEW' } }),
  ]);
  return { totalUsers, totalBooks, pendingModeration };
}

export async function listAdminUsers(input: { q?: string | undefined; page: number; limit: number }) {
  const where = input.q ? {
    OR: [
      { name: { contains: input.q } },
      { email: { contains: input.q } },
    ],
  } : {};
  const [users, total] = await prisma.$transaction([
    prisma.user.findMany({
      where,
      select: { id: true, name: true, email: true, role: true, isDisabled: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
      skip: (input.page - 1) * input.limit,
      take: input.limit,
    }),
    prisma.user.count({ where }),
  ]);
  return { users, pagination: { page: input.page, limit: input.limit, total, pages: Math.ceil(total / input.limit) } };
}

export async function listBooksForModeration(rightsStatus: BookRightsStatus | null, q: string | undefined, page: number, limit: number) {
  const where = {
    ...(rightsStatus ? { rightsStatus } : {}),
    ...(q ? { OR: [{ title: { contains: q } }, { author: { contains: q } }] } : {}),
  };
  const [books, total] = await prisma.$transaction([
    prisma.book.findMany({
      where,
      include: { owner: { select: publicUserSelect } },
      orderBy: { createdAt: 'asc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.book.count({ where }),
  ]);
  return { books, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}

export async function changeBookRightsStatus(bookId: string, rightsStatus: BookRightsStatus) {
  return prisma.book.update({ where: { id: bookId }, data: { rightsStatus }, include: { owner: { select: publicUserSelect } } });
}

export async function disableUserAccount(userId: string, disabled: boolean) {
  return prisma.$transaction(async (transaction) => {
    const currentUser = await transaction.user.findUnique({
      where: { id: userId },
      select: { role: true, isDisabled: true },
    });
    if (!currentUser) throw new AppError(404, 'User not found');
    if (disabled && !currentUser.isDisabled && currentUser.role === 'ADMIN') {
      const activeAdmins = await transaction.user.count({ where: { role: 'ADMIN', isDisabled: false } });
      if (activeAdmins <= 1) throw new AppError(409, 'The last active administrator cannot be disabled');
    }

    const user = await transaction.user.update({
      where: { id: userId },
      data: { isDisabled: disabled },
      select: { id: true, name: true, email: true, role: true, isDisabled: true, createdAt: true, updatedAt: true },
    });
    if (disabled) {
      await transaction.authSession.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    return user;
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}
