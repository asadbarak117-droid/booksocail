import type { BookRightsStatus } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { publicUserSelect } from './auth-service.js';

export async function listBooksForModeration(rightsStatus: BookRightsStatus, page: number, limit: number) {
  const where = { rightsStatus };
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
  });
}
