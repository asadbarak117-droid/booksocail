import type { RequestHandler } from 'express';
import { createBook, deleteOwnedBook, getPublishedBook, listOwnedBooks, listPublishedBooks, updateOwnedBook } from '../services/book-service.js';
import { AppError } from '../utils/app-error.js';
import { sendSuccess } from '../utils/response.js';
import { idParamsSchema, listBooksQuerySchema, userIdParamsSchema } from '../validators/books.js';

export const listBooks: RequestHandler = async (request, response) => {
  const query = listBooksQuerySchema.safeParse(request.query);
  if (!query.success) throw new AppError(400, 'Invalid book search or pagination parameters');
  const result = await listPublishedBooks(query.data);
  return sendSuccess(response, 200, 'Books retrieved successfully', result);
};

export const listMyBooks: RequestHandler = async (request, response) => {
  const query = listBooksQuerySchema.pick({ page: true, limit: true }).safeParse(request.query);
  if (!query.success) throw new AppError(400, 'Invalid pagination parameters');
  const result = await listOwnedBooks(request.auth!.userId, query.data.page, query.data.limit);
  return sendSuccess(response, 200, 'Your books retrieved successfully', result);
};

export const listUserBooks: RequestHandler = async (request, response) => {
  const params = userIdParamsSchema.safeParse(request.params);
  const query = listBooksQuerySchema.pick({ page: true, limit: true }).safeParse(request.query);
  if (!params.success || !query.success) throw new AppError(400, 'Invalid user ID or pagination parameters');
  const result = await listPublishedBooks({ ...query.data, ownerId: params.data.userId });
  return sendSuccess(response, 200, 'User books retrieved successfully', result);
};

export const getBook: RequestHandler = async (request, response) => {
  const params = idParamsSchema.safeParse(request.params);
  if (!params.success) throw new AppError(400, 'Invalid book ID');
  const book = await getPublishedBook(params.data.bookId);
  return sendSuccess(response, 200, 'Book retrieved successfully', { book });
};

export const createBookController: RequestHandler = async (request, response) => {
  const book = await createBook(request.auth!.userId, request.body);
  return sendSuccess(response, 201, 'Book submitted for rights review', { book });
};

export const updateBookController: RequestHandler = async (request, response) => {
  const params = idParamsSchema.safeParse(request.params);
  if (!params.success) throw new AppError(400, 'Invalid book ID');
  const book = await updateOwnedBook(params.data.bookId, request.auth!.userId, request.body);
  return sendSuccess(response, 200, 'Book updated successfully', { book });
};

export const deleteBookController: RequestHandler = async (request, response) => {
  const params = idParamsSchema.safeParse(request.params);
  if (!params.success) throw new AppError(400, 'Invalid book ID');
  await deleteOwnedBook(params.data.bookId, request.auth!.userId);
  return sendSuccess(response, 200, 'Book deleted successfully', {});
};
