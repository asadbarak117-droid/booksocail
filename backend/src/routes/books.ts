import { Router } from 'express';
import { createBookController, deleteBookController, getBook, listBooks, listMyBooks, listUserBooks, updateBookController } from '../controllers/book-controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { validateBody } from '../middleware/validate.js';
import { createBookSchema, updateBookSchema } from '../validators/books.js';

export const booksRouter = Router();
booksRouter.get('/', listBooks);
booksRouter.get('/mine', authenticate, listMyBooks);
booksRouter.get('/user/:userId', listUserBooks);
booksRouter.get('/:bookId', getBook);
booksRouter.post('/', authenticate, validateBody(createBookSchema), createBookController);
booksRouter.patch('/:bookId', authenticate, validateBody(updateBookSchema), updateBookController);
booksRouter.delete('/:bookId', authenticate, deleteBookController);
