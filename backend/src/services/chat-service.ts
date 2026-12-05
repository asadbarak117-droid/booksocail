import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/app-error.js';
import { publishedRights } from './book-service.js';

const messageUserSelect = { id: true, name: true } as const;

export async function getOrCreateBookRoom(bookId: string) {
  const book = await prisma.book.findFirst({ where: { id: bookId, rightsStatus: { in: publishedRights } }, select: { id: true } });
  if (!book) throw new AppError(404, 'Book not found');
  return prisma.bookChatRoom.upsert({
    where: { bookId },
    create: { bookId },
    update: {},
    include: { book: { select: { id: true, title: true } } },
  });
}

export async function listChatMessages(roomId: string, page: number, limit: number) {
  const room = await prisma.bookChatRoom.findFirst({
    where: { id: roomId, book: { rightsStatus: { in: publishedRights } } },
    select: { id: true },
  });
  if (!room) throw new AppError(404, 'Chat room not found');
  const [messages, total] = await prisma.$transaction([
    prisma.chatMessage.findMany({ where: { roomId }, select: { id: true, content: true, createdAt: true, user: { select: messageUserSelect } }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }], skip: (page - 1) * limit, take: limit }),
    prisma.chatMessage.count({ where: { roomId } }),
  ]);
  return { messages, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}

export async function sendChatMessage(roomId: string, userId: string, content: string) {
  const room = await prisma.bookChatRoom.findFirst({
    where: { id: roomId, book: { rightsStatus: { in: publishedRights } } },
    select: { id: true },
  });
  if (!room) throw new AppError(404, 'Chat room not found');
  return prisma.chatMessage.create({
    data: { roomId, userId, content },
    select: { id: true, content: true, createdAt: true, user: { select: messageUserSelect } },
  });
}

export async function deleteOwnChatMessage(messageId: string, userId: string) {
  const result = await prisma.chatMessage.deleteMany({ where: { id: messageId, userId } });
  if (result.count === 0) throw new AppError(404, 'Message not found');
}
