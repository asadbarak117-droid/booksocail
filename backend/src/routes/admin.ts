import { Router } from 'express';
import { getAdminStats, listAdminUsersController, listModerationBooks, updateBookRights, updateUserStatus } from '../controllers/admin-controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireRole } from '../middleware/require-role.js';
import { validateBody } from '../middleware/validate.js';
import { rightsStatusSchema } from '../validators/admin.js';

export const adminRouter = Router();
adminRouter.use(authenticate, requireRole('ADMIN'));
adminRouter.get('/stats', getAdminStats);
adminRouter.get('/users', listAdminUsersController);
adminRouter.get('/books', listModerationBooks);
adminRouter.patch('/books/:bookId/rights', validateBody(rightsStatusSchema), updateBookRights);
adminRouter.patch('/users/:userId/status', updateUserStatus);
