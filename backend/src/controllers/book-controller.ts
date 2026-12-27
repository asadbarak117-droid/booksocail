import type { RequestHandler } from "express";

import {
  createBook,
  deleteOwnedBook,
  getPublishedBook,
  listOwnedBooks,
  listPublishedBooks,
  updateOwnedBook,
} from "../services/book-service.js";

import { deleteBookPdf, uploadBookPdf } from "../services/storage-service.js";

import { AppError } from "../utils/app-error.js";
import { sendSuccess } from "../utils/response.js";

import {
  createBookSchema,
  idParamsSchema,
  listBooksQuerySchema,
  userIdParamsSchema,
} from "../validators/books.js";

export const listBooks: RequestHandler = async (request, response) => {
  const query = listBooksQuerySchema.safeParse(request.query);

  if (!query.success) {
    throw new AppError(400, "Invalid book search or pagination parameters");
  }

  const result = await listPublishedBooks(query.data);

  return sendSuccess(response, 200, "Books retrieved successfully", result);
};

export const listMyBooks: RequestHandler = async (request, response) => {
  const query = listBooksQuerySchema
    .pick({ page: true, limit: true })
    .safeParse(request.query);

  if (!query.success) {
    throw new AppError(400, "Invalid pagination parameters");
  }

  const result = await listOwnedBooks(
    request.auth!.userId,
    query.data.page,
    query.data.limit,
  );

  return sendSuccess(
    response,
    200,
    "Your books retrieved successfully",
    result,
  );
};

export const listUserBooks: RequestHandler = async (request, response) => {
  const params = userIdParamsSchema.safeParse(request.params);

  const query = listBooksQuerySchema
    .pick({ page: true, limit: true })
    .safeParse(request.query);

  if (!params.success || !query.success) {
    throw new AppError(400, "Invalid user ID or pagination parameters");
  }

  const result = await listPublishedBooks({
    ...query.data,
    ownerId: params.data.userId,
  });

  return sendSuccess(
    response,
    200,
    "User books retrieved successfully",
    result,
  );
};

export const getBook: RequestHandler = async (request, response) => {
  const params = idParamsSchema.safeParse(request.params);

  if (!params.success) {
    throw new AppError(400, "Invalid book ID");
  }

  const book = await getPublishedBook(params.data.bookId);

  const { pdfKey: _privatePdfKey, ...safeBook } = book;

  return sendSuccess(response, 200, "Book retrieved successfully", {
    book: {
      ...safeBook,
      hasPdf: Boolean(book.pdfKey),
    },
  });
};

export const createBookController: RequestHandler = async (
  request,
  response,
) => {
  const rawYear = request.body.publishedYear;

  const parsed = createBookSchema.safeParse({
    ...request.body,
    publishedYear:
      rawYear === null || rawYear === "" || rawYear === undefined
        ? null
        : Number(rawYear),
  });

  if (!parsed.success) {
    throw new AppError(400, "Invalid book details");
  }

  let pdfKey: string | null = null;

  if (request.file) {
    const fileBuffer = request.file.buffer;

    if (fileBuffer.subarray(0, 5).toString() !== "%PDF-") {
      throw new AppError(400, "The uploaded file is not a valid PDF");
    }

    pdfKey = await uploadBookPdf(request.auth!.userId, fileBuffer);
  }

  try {
    const book = await createBook(request.auth!.userId, {
      title: parsed.data.title,
      author: parsed.data.author,
      publisher: parsed.data.publisher ?? null,
      publishedYear: parsed.data.publishedYear ?? null,
      category: parsed.data.category,
      language: parsed.data.language ?? "English",
      description: parsed.data.description,
      ...(parsed.data.coverUrl ? { coverUrl: parsed.data.coverUrl } : {}),
      ...(pdfKey ? { pdfKey } : {}),
    });

    const { pdfKey: _privatePdfKey, ...safeBook } = book;

    return sendSuccess(response, 201, "Book submitted for rights review", {
      book: {
        ...safeBook,
        hasPdf: Boolean(pdfKey),
      },
    });
  } catch (error) {
    if (pdfKey) {
      try {
        await deleteBookPdf(pdfKey);
      } catch {
        // Preserve the original database error.
      }
    }

    throw error;
  }
};

export const updateBookController: RequestHandler = async (
  request,
  response,
) => {
  const params = idParamsSchema.safeParse(request.params);

  if (!params.success) {
    throw new AppError(400, "Invalid book ID");
  }

  const book = await updateOwnedBook(
    params.data.bookId,
    request.auth!.userId,
    request.body,
  );

  const { pdfKey: _privatePdfKey, ...safeBook } = book;

  return sendSuccess(response, 200, "Book updated successfully", {
    book: {
      ...safeBook,
      hasPdf: Boolean(book.pdfKey),
    },
  });
};

export const deleteBookController: RequestHandler = async (
  request,
  response,
) => {
  const params = idParamsSchema.safeParse(request.params);

  if (!params.success) {
    throw new AppError(400, "Invalid book ID");
  }

  const result = await deleteOwnedBook(
    params.data.bookId,
    request.auth!.userId,
  );

  if (result.deletedPdfKey) {
    try {
      await deleteBookPdf(result.deletedPdfKey);
    } catch {
      // The database record is already deleted.
      // Storage cleanup can be retried separately.
    }
  }

  return sendSuccess(response, 200, "Book deleted successfully", {});
};
