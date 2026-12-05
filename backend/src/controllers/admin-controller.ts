import type { RequestHandler } from 'express';
import { changeBookRightsStatus, listBooksForModeration } from '../services/moderation-service.js';
import { AppError } from '../utils/app-error.js';
import { sendSuccess } from '../utils/response.js';
import { idParamsSchema } from '../validators/books.js';
import { reviewQueueQuerySchema, rightsStatusSchema, userStatusSchema } from '../validators/admin.js';
import { disableUserAccount } from '../services/moderation-service.js';

export const listModerationBooks: RequestHandler = async (request, response) => {
  const query = reviewQueueQuerySchema.safeParse(request.query);
  if (!query.success) throw new AppError(400, 'Invalid review queue parameters');
  const result = await listBooksForModeration(query.data.rightsStatus, query.data.page, query.data.limit);
  return sendSuccess(response, 200, 'Moderation queue retrieved successfully', result);
};

export const updateBookRights: RequestHandler = async (request, response) => {
  const params = idParamsSchema.safeParse(request.params);
  const body = rightsStatusSchema.safeParse(request.body);
  if (!params.success || !body.success) throw new AppError(400, 'Invalid book ID or rights status');
  const book = await changeBookRightsStatus(params.data.bookId, body.data.rightsStatus);
  return sendSuccess(response, 200, 'Book rights status updated successfully', { book });
};

export const updateUserStatus: RequestHandler = async (request, response) => {
  const userId = typeof request.params.userId === 'string' ? request.params.userId : '';
  const body = userStatusSchema.safeParse(request.body);
  if (!userId || !body.success) throw new AppError(400, 'Invalid user ID or account status');
  if (request.auth?.userId === userId && body.data.disabled) throw new AppError(400, 'Administrators cannot disable their own account');
  const user = await disableUserAccount(userId, body.data.disabled);
  return sendSuccess(response, 200, 'User account status updated successfully', { user });
};
