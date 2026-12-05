import type { Request, Response } from 'express';
import { env } from '../config/env.js';

export const SESSION_COOKIE_NAME = 'bookscial_session';
const SESSION_COOKIE_PATH = '/api/v1/auth';

function cookieOptions(maxAge?: number) {
  return {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: env.SESSION_COOKIE_SAME_SITE,
    path: SESSION_COOKIE_PATH,
    ...(maxAge === undefined ? {} : { maxAge }),
  } as const;
}

export function setSessionCookie(response: Response, value: string, maxAge: number) {
  response.cookie(SESSION_COOKIE_NAME, value, cookieOptions(maxAge));
}

export function clearSessionCookie(response: Response) {
  response.clearCookie(SESSION_COOKIE_NAME, cookieOptions());
}

export function readSessionCookie(request: Request) {
  const cookieHeader = request.header('cookie');
  if (!cookieHeader) return null;

  for (const part of cookieHeader.split(';')) {
    const separator = part.indexOf('=');
    if (separator < 0 || part.slice(0, separator).trim() !== SESSION_COOKIE_NAME) continue;
    const value = part.slice(separator + 1).trim();
    try {
      return decodeURIComponent(value);
    } catch {
      return null;
    }
  }
  return null;
}
