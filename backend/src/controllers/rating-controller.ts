import type { RequestHandler } from 'express';
import { getBookRatingSummary, getUserBookRating, removeBookRating, upsertBookRating } from '../services/rating-service.js';
import { AppError } from '../utils/app-error.js';
import { sendSuccess } from '../utils/response.js';
import { bookIdParamsSchema } from '../validators/social.js';

function parseBookId(request: Parameters<RequestHandler>[0]) {
  const parsed = bookIdParamsSchema.safeParse(request.params);
  if (!parsed.success) throw new AppError(400, 'Invalid book ID');
  return parsed.data.bookId;
}

export const getRatingSummary: RequestHandler = async (request, response) => {
  const summary = await getBookRatingSummary(parseBookId(request));
  return sendSuccess(response, 200, 'Rating summary retrieved successfully', summary);
};

export const getMyRating: RequestHandler = async (request, response) => {
  const rating = await getUserBookRating(request.auth!.userId, parseBookId(request));
  return sendSuccess(response, 200, 'Your rating retrieved successfully', rating);
};

export const rateBook: RequestHandler = async (request, response) => {
  const body = request.body as { value: number };
  const rating = await upsertBookRating(request.auth!.userId, parseBookId(request), body.value);
  return sendSuccess(response, 200, 'Rating saved successfully', { rating });
};

export const deleteRating: RequestHandler = async (request, response) => {
  await removeBookRating(request.auth!.userId, parseBookId(request));
  return sendSuccess(response, 200, 'Rating removed successfully', {});
};
