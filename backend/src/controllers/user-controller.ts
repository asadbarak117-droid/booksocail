import type { RequestHandler } from 'express';
import { getUserProfile, updateUserProfile } from '../services/user-service.js';
import { sendSuccess } from '../utils/response.js';
import { AppError } from '../utils/app-error.js';

export const getMe: RequestHandler = async (request, response) => {
  const user = await getUserProfile(request.auth!.userId);
  if (!user) throw new AppError(404, 'User not found');
  return sendSuccess(response, 200, 'Profile retrieved successfully', { user });
};

export const updateMe: RequestHandler = async (request, response) => {
  const user = await updateUserProfile(request.auth!.userId, request.body as { name?: string; bio?: string | null });
  return sendSuccess(response, 200, 'Profile updated successfully', { user });
};
