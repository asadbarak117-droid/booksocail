import type { RequestHandler } from 'express';
import { addFavorite, listFavorites, removeFavorite } from '../services/favorite-service.js';
import { AppError } from '../utils/app-error.js';
import { sendSuccess } from '../utils/response.js';
import { bookIdParamsSchema, paginationQuerySchema } from '../validators/social.js';

export const getFavorites: RequestHandler = async (request, response) => {
  const query = paginationQuerySchema.safeParse(request.query);
  if (!query.success) throw new AppError(400, 'Invalid pagination parameters');
  const result = await listFavorites(request.auth!.userId, query.data.page, query.data.limit);
  return sendSuccess(response, 200, 'Favorites retrieved successfully', result);
};

export const addFavoriteController: RequestHandler = async (request, response) => {
  const params = bookIdParamsSchema.safeParse(request.params);
  if (!params.success) throw new AppError(400, 'Invalid book ID');
  const favorite = await addFavorite(request.auth!.userId, params.data.bookId);
  return sendSuccess(response, 201, 'Book added to favorites', { favorite });
};

export const removeFavoriteController: RequestHandler = async (request, response) => {
  const params = bookIdParamsSchema.safeParse(request.params);
  if (!params.success) throw new AppError(400, 'Invalid book ID');
  await removeFavorite(request.auth!.userId, params.data.bookId);
  return sendSuccess(response, 200, 'Favorite removed successfully', {});
};
