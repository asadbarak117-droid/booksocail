import { Router } from 'express';
import { getMe, updateMe } from '../controllers/user-controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { validateBody } from '../middleware/validate.js';
import { updateProfileSchema } from '../validators/auth.js';

export const usersRouter = Router();
usersRouter.use(authenticate);
usersRouter.get('/me', getMe);
usersRouter.patch('/me', validateBody(updateProfileSchema), updateMe);
