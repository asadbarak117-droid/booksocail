import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/app-error.js';
import { publishedRights } from './book-service.js';
import { publicBookOwnerSelect } from './auth-service.js';

const favoriteRelations = { book: { include: { owner: { select: publicBookOwnerSelect } } } } as const;

export async function listFavorites(userId: string, page: number, limit: number) {
  const where = { userId, book: { rightsStatus: { in: publishedRights } } };
  const [favorites, total] = await prisma.$transaction([
    prisma.favorite.findMany({ where, include: favoriteRelations, orderBy: { createdAt: 'desc' }, skip: (page - 1) * limit, take: limit }),
    prisma.favorite.count({ where }),
  ]);
  return { favorites, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}

export async function addFavorite(userId: string, bookId: string) {
  const book = await prisma.book.findFirst({ where: { id: bookId, rightsStatus: { in: publishedRights } }, select: { id: true } });
  if (!book) throw new AppError(404, 'Book not found');
  return prisma.favorite.create({ data: { userId, bookId }, include: favoriteRelations });
}

export async function removeFavorite(userId: string, bookId: string) {
  const result = await prisma.favorite.deleteMany({ where: { userId, bookId } });
  if (result.count === 0) throw new AppError(404, 'Favorite not found');
}
