import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/app-error.js';
import { publishedRights } from './book-service.js';

export async function getBookRatingSummary(bookId: string) {
  const book = await prisma.book.findFirst({ where: { id: bookId, rightsStatus: { in: publishedRights } }, select: { id: true } });
  if (!book) throw new AppError(404, 'Book not found');
  const aggregate = await prisma.bookRating.aggregate({ where: { bookId }, _avg: { value: true }, _count: { _all: true } });
  return { average: aggregate._avg.value ?? 0, count: aggregate._count._all };
}

export async function getUserBookRating(userId: string, bookId: string) {
  const book = await prisma.book.findFirst({ where: { id: bookId, rightsStatus: { in: publishedRights } }, select: { id: true } });
  if (!book) throw new AppError(404, 'Book not found');
  const rating = await prisma.bookRating.findUnique({ where: { userId_bookId: { userId, bookId } }, select: { value: true } });
  return { rating: rating?.value ?? null };
}

export async function upsertBookRating(userId: string, bookId: string, value: number) {
  const book = await prisma.book.findFirst({ where: { id: bookId, rightsStatus: { in: publishedRights } }, select: { id: true } });
  if (!book) throw new AppError(404, 'Book not found');
  return prisma.bookRating.upsert({
    where: { userId_bookId: { userId, bookId } },
    create: { userId, bookId, value },
    update: { value },
    select: { id: true, value: true, createdAt: true, updatedAt: true },
  });
}

export async function removeBookRating(userId: string, bookId: string) {
  const result = await prisma.bookRating.deleteMany({ where: { userId, bookId } });
  if (result.count === 0) throw new AppError(404, 'Rating not found');
}
