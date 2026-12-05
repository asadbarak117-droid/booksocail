import { Router } from 'express';
import { deleteRating, getMyRating, getRatingSummary, rateBook } from '../controllers/rating-controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { validateBody } from '../middleware/validate.js';
import { ratingSchema } from '../validators/social.js';

export const ratingsRouter = Router();
ratingsRouter.get('/:bookId/mine', authenticate, getMyRating);
ratingsRouter.get('/:bookId', getRatingSummary);
ratingsRouter.post('/:bookId', authenticate, validateBody(ratingSchema), rateBook);
ratingsRouter.put('/:bookId', authenticate, validateBody(ratingSchema), rateBook);
ratingsRouter.delete('/:bookId', authenticate, deleteRating);
