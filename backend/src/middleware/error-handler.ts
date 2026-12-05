import type { ErrorRequestHandler } from 'express';
import { Prisma } from '@prisma/client';
import { AppError } from '../utils/app-error.js';

export const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  void _next;

  if (typeof error === 'object' && error !== null && 'type' in error && error.type === 'entity.too.large') {
    response.status(413).json({ success: false, message: 'Request body is too large' });
    return;
  }

  if (error instanceof AppError) {
    response.status(error.statusCode).json({ success: false, message: error.message });
    return;
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      response.status(409).json({ success: false, message: 'A record with those details already exists' });
      return;
    }
    if (error.code === 'P2025') {
      response.status(404).json({ success: false, message: 'Record not found' });
      return;
    }
  }

  if (error instanceof SyntaxError && 'body' in error) {
    response.status(400).json({ success: false, message: 'Request body must contain valid JSON' });
    return;
  }

  if (response.headersSent) return;
  response.status(500).json({ success: false, message: 'Internal server error' });
};
