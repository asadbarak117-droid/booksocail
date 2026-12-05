import { Router } from 'express';
import { changePassword, login, logout, register } from '../controllers/auth-controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { rateLimit } from '../middleware/rate-limit.js';
import { validateBody } from '../middleware/validate.js';
import { changePasswordSchema, loginSchema, registerSchema } from '../validators/auth.js';

export const authRouter = Router();
const authRateLimit = rateLimit({ limit: 10, windowMs: 15 * 60 * 1000 });

authRouter.post('/register', authRateLimit, validateBody(registerSchema), register);
authRouter.post('/login', authRateLimit, validateBody(loginSchema), login);
authRouter.post('/logout', authenticate, logout);
authRouter.patch('/password', authenticate, validateBody(changePasswordSchema), changePassword);
