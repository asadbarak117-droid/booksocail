import type { RequestHandler } from 'express';
import { changeUserPassword, endUserSession, loginUser, registerUser } from '../services/auth-service.js';
import { sendSuccess } from '../utils/response.js';

export const register: RequestHandler = async (request, response) => {
  const result = await registerUser(request.body as { name: string; email: string; password: string });
  return sendSuccess(response, 201, 'Account created successfully', { user: result.user, token: result.token });
};

export const login: RequestHandler = async (request, response) => {
  const result = await loginUser(request.body as { email: string; password: string });
  return sendSuccess(response, 200, 'Logged in successfully', { user: result.user, token: result.token });
};

export const logout: RequestHandler = async (request, response) => {
  const auth = request.auth!;
  await endUserSession(auth.userId, auth.tokenId);
  return sendSuccess(response, 200, 'Logged out successfully', {});
};

export const changePassword: RequestHandler = async (request, response) => {
  const auth = request.auth!;
  const body = request.body as { currentPassword: string; newPassword: string };
  await changeUserPassword(auth.userId, body.currentPassword, body.newPassword);
  return sendSuccess(response, 200, 'Password changed successfully. Please log in again.', {});
};
