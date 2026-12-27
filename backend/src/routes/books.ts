import { Router, type RequestHandler } from "express";

import {
  createBookController,
  deleteBookController,
  getBook,
  listBooks,
  listMyBooks,
  listUserBooks,
  updateBookController,
} from "../controllers/book-controller.js";

import { authenticate } from "../middleware/authenticate.js";
import { uploadBookPdf } from "../middleware/upload-book-pdf.js";
import { validateBody } from "../middleware/validate.js";

import { updateBookSchema } from "../validators/books.js";

export const booksRouter = Router();

/**
 * Convert multipart form values into the expected types.
 * JSON requests are left compatible.
 */
const normalizeBookForm: RequestHandler = (request, _response, next) => {
  if (request.body && typeof request.body === "object") {
    const year = request.body.publishedYear;

    if (typeof year === "string") {
      request.body.publishedYear = year.trim() === "" ? null : Number(year);
    }

    if (
      typeof request.body.publisher === "string" &&
      request.body.publisher.trim() === ""
    ) {
      request.body.publisher = null;
    }
  }

  next();
};

booksRouter.get("/", listBooks);

booksRouter.get("/mine", authenticate, listMyBooks);

booksRouter.get("/user/:userId", listUserBooks);

booksRouter.get("/:bookId", getBook);

// Create a book with an optional PDF attachment.
booksRouter.post(
  "/",
  authenticate,
  uploadBookPdf.single("pdf"),
  normalizeBookForm,
  createBookController,
);

booksRouter.patch(
  "/:bookId",
  authenticate,
  validateBody(updateBookSchema),
  updateBookController,
);

booksRouter.delete("/:bookId", authenticate, deleteBookController);
