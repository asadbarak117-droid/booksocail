import type { ErrorRequestHandler } from "express";
import multer from "multer";
import { Prisma } from "@prisma/client";
import { AppError } from "../utils/app-error.js";

export const errorHandler: ErrorRequestHandler = (
  error,
  _request,
  response,
  next,
) => {
  // Do not send another response if headers were already sent
  if (response.headersSent) {
    return next(error);
  }

  // Multer upload errors
  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      response.status(413).json({
        success: false,
        message: "PDF file must not exceed 10 MB",
      });
      return;
    }

    if (error.code === "LIMIT_FILE_COUNT") {
      response.status(400).json({
        success: false,
        message: "Only one PDF file is allowed",
      });
      return;
    }

    response.status(400).json({
      success: false,
      message: "Invalid PDF upload",
    });
    return;
  }

  // Request body too large
  if (
    typeof error === "object" &&
    error !== null &&
    "type" in error &&
    error.type === "entity.too.large"
  ) {
    response.status(413).json({
      success: false,
      message: "Request body is too large",
    });
    return;
  }

  // Application errors
  if (error instanceof AppError) {
    response.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
    return;
  }

  // Prisma database errors
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      response.status(409).json({
        success: false,
        message: "A record with those details already exists",
      });
      return;
    }

    if (error.code === "P2025") {
      response.status(404).json({
        success: false,
        message: "Record not found",
      });
      return;
    }
  }

  // Invalid JSON
  if (error instanceof SyntaxError && "body" in error) {
    response.status(400).json({
      success: false,
      message: "Request body must contain valid JSON",
    });
    return;
  }

  // Unknown errors
  response.status(500).json({
    success: false,
    message: "Internal server error",
  });
};
