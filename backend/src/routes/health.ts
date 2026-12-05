import { Router } from 'express';
import { prisma } from '../lib/prisma.js';

export const healthRouter = Router();

healthRouter.get('/', async (_request, response) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    response.json({ success: true, message: 'Operation successful', data: { status: 'ok', database: 'connected', service: 'bookscial-api' } });
  } catch {
    response.status(503).json({ success: false, message: 'Service temporarily unavailable' });
  }
});
