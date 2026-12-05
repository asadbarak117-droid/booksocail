import type { RequestHandler } from 'express';
import { changeUserPassword, endUserSession, loginUser, refreshUserSession, registerUser } from '../services/auth-service.js';
import { sendSuccess } from '../utils/response.js';
import { clearSessionCookie, readSessionCookie, setSessionCookie } from '../utils/session-cookie.js';
import { AppError } from '../utils/app-error.js';

export const register: RequestHandler = async (request, response) => {
  const result = await registerUser(request.body as { name: string; email: string; password: string });
  setSessionCookie(response, result.refreshCookie, result.cookieMaxAgeMs);
  return sendSuccess(response, 201, 'Account created successfully', { user: result.user, accessToken: result.accessToken });
};

export const login: RequestHandler = async (request, response) => {
  const result = await loginUser(request.body as { email: string; password: string });
  setSessionCookie(response, result.refreshCookie, result.cookieMaxAgeMs);
  return sendSuccess(response, 200, 'Logged in successfully', { user: result.user, accessToken: result.accessToken });
};

export const refresh: RequestHandler = async (request, response) => {
  try {
    const cookie = readSessionCookie(request);
    if (!cookie) throw new AppError(401, 'Session is invalid or expired');
    const result = await refreshUserSession(cookie);
    setSessionCookie(response, result.refreshCookie, result.cookieMaxAgeMs);
    return sendSuccess(response, 200, 'Session refreshed successfully', { accessToken: result.accessToken });
  } catch (error) {
    clearSessionCookie(response);
    throw error;
  }
};

export const logout: RequestHandler = async (request, response) => {
  const auth = request.auth!;
  await endUserSession(auth.userId, auth.sessionId);
  clearSessionCookie(response);
  return sendSuccess(response, 200, 'Logged out successfully', {});
};

export const changePassword: RequestHandler = async (request, response) => {
  const auth = request.auth!;
  const body = request.body as { currentPassword: string; newPassword: string };
  await changeUserPassword(auth.userId, body.currentPassword, body.newPassword);
  return sendSuccess(response, 200, 'Password changed successfully. Please log in again.', {});
};
