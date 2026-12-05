import type { RequestHandler } from 'express';
import { getOrCreateBookRoom, listChatMessages, sendChatMessage, deleteOwnChatMessage } from '../services/chat-service.js';
import { AppError } from '../utils/app-error.js';
import { sendSuccess } from '../utils/response.js';
import { bookIdParamsSchema, messageIdParamsSchema, messageSchema, paginationQuerySchema, roomIdParamsSchema } from '../validators/social.js';

export const getBookRoom: RequestHandler = async (request, response) => {
  const params = bookIdParamsSchema.safeParse(request.params);
  if (!params.success) throw new AppError(400, 'Invalid book ID');
  const room = await getOrCreateBookRoom(params.data.bookId);
  return sendSuccess(response, 200, 'Chat room retrieved successfully', { room });
};

export const getMessages: RequestHandler = async (request, response) => {
  const params = roomIdParamsSchema.safeParse(request.params);
  const query = paginationQuerySchema.safeParse(request.query);
  if (!params.success || !query.success) throw new AppError(400, 'Invalid room ID or pagination parameters');
  const result = await listChatMessages(params.data.roomId, query.data.page, query.data.limit);
  return sendSuccess(response, 200, 'Chat messages retrieved successfully', result);
};

export const postMessage: RequestHandler = async (request, response) => {
  const params = roomIdParamsSchema.safeParse(request.params);
  const body = messageSchema.safeParse(request.body);
  if (!params.success || !body.success) throw new AppError(400, 'Invalid room ID or message');
  const message = await sendChatMessage(params.data.roomId, request.auth!.userId, body.data.content);
  return sendSuccess(response, 201, 'Message sent successfully', { message });
};

export const deleteMessage: RequestHandler = async (request, response) => {
  const params = messageIdParamsSchema.safeParse(request.params);
  if (!params.success) throw new AppError(400, 'Invalid message ID');
  await deleteOwnChatMessage(params.data.messageId, request.auth!.userId);
  return sendSuccess(response, 200, 'Message deleted successfully', {});
};
