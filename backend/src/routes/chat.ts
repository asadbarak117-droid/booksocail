import { Router } from 'express';
import { deleteMessage, getBookRoom, getMessages, postMessage } from '../controllers/chat-controller.js';
import { authenticate } from '../middleware/authenticate.js';

export const chatRouter = Router();
chatRouter.use(authenticate);
chatRouter.get('/books/:bookId/room', getBookRoom);
chatRouter.get('/rooms/:roomId/messages', getMessages);
chatRouter.post('/rooms/:roomId/messages', postMessage);
chatRouter.delete('/messages/:messageId', deleteMessage);
