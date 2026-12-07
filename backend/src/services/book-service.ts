import { BookRightsStatus, Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/app-error.js';
import { publicBookOwnerSelect } from './auth-service.js';

export const publishedRights = [BookRightsStatus.AUTHORIZED, BookRightsStatus.PUBLIC_DOMAIN, BookRightsStatus.LICENSED];

const bookRelations = {
  owner: { select: publicBookOwnerSelect },
  _count: { select: { favorites: true, ratings: true } },
} satisfies Prisma.BookInclude;

export async function listPublishedBooks(input: { q?: string | undefined; category?: string | undefined; language?: string | undefined; page: number; limit: number; ownerId?: string | undefined }) {
  const where: Prisma.BookWhereInput = {
    rightsStatus: { in: publishedRights },
    ...(input.category ? { category: { equals: input.category } } : {}),
    ...(input.language ? { language: { equals: input.language } } : {}),
    ...(input.ownerId ? { ownerId: input.ownerId } : {}),
    ...(input.q ? { OR: [
      { title: { contains: input.q } },
      { author: { contains: input.q } },
      { description: { contains: input.q } },
    ] } : {}),
  };
  const [books, total] = await prisma.$transaction([
    prisma.book.findMany({ where, include: bookRelations, orderBy: { createdAt: 'desc' }, skip: (input.page - 1) * input.limit, take: input.limit }),
    prisma.book.count({ where }),
  ]);
  const ratings = books.length ? await prisma.bookRating.groupBy({
    by: ['bookId'],
    where: { bookId: { in: books.map((book) => book.id) } },
    _avg: { value: true },
    _count: { _all: true },
  }) : [];
  const ratingByBookId = new Map(ratings.map((rating) => [rating.bookId, { average: rating._avg.value ?? 0, count: rating._count._all }]));
  const booksWithRatings = books.map((book) => ({ ...book, rating: ratingByBookId.get(book.id)?.average ?? 0, ratingCount: ratingByBookId.get(book.id)?.count ?? 0 }));
  return { books: booksWithRatings, pagination: { page: input.page, limit: input.limit, total, pages: Math.ceil(total / input.limit) } };
}

export async function listOwnedBooks(userId: string, page: number, limit: number) {
  const where = { ownerId: userId, rightsStatus: { not: BookRightsStatus.REMOVED } };
  const [books, total] = await prisma.$transaction([
    prisma.book.findMany({ where, include: bookRelations, orderBy: { createdAt: 'desc' }, skip: (page - 1) * limit, take: limit }),
    prisma.book.count({ where }),
  ]);
  return { books, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}

export async function getPublishedBook(bookId: string) {
  const book = await prisma.book.findFirst({ where: { id: bookId, rightsStatus: { in: publishedRights } }, include: bookRelations });
  if (!book) throw new AppError(404, 'Book not found');
  return book;
}

export async function createBook(ownerId: string, input: Prisma.BookCreateInput) {
  return prisma.book.create({
    data: { ...input, owner: { connect: { id: ownerId } }, rightsStatus: BookRightsStatus.PENDING_REVIEW },
    include: bookRelations,
  });
}

export async function updateOwnedBook(bookId: string, ownerId: string, data: Prisma.BookUpdateInput) {
  const book = await prisma.book.findUnique({ where: { id: bookId }, select: { id: true, ownerId: true, rightsStatus: true } });
  if (!book || book.rightsStatus === BookRightsStatus.REMOVED) throw new AppError(404, 'Book not found');
  if (book.ownerId !== ownerId) throw new AppError(403, 'You do not own this book');
  return prisma.book.update({ where: { id: bookId }, data, include: bookRelations });
}

export async function deleteOwnedBook(bookId: string, ownerId: string) {
  const book = await prisma.book.findUnique({ where: { id: bookId }, select: { id: true, ownerId: true } });
  if (!book) throw new AppError(404, 'Book not found');
  if (book.ownerId !== ownerId) throw new AppError(403, 'You do not own this book');
  await prisma.book.delete({ where: { id: bookId } });
}
