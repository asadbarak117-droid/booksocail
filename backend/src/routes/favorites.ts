import { Router } from 'express';
import { addFavoriteController, getFavorites, removeFavoriteController } from '../controllers/favorite-controller.js';
import { authenticate } from '../middleware/authenticate.js';

export const favoritesRouter = Router();
favoritesRouter.use(authenticate);
favoritesRouter.get('/', getFavorites);
favoritesRouter.post('/:bookId', addFavoriteController);
favoritesRouter.delete('/:bookId', removeFavoriteController);
