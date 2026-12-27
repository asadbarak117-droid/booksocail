import multer from "multer";
import { AppError } from "../utils/app-error.js";

export const uploadBookPdf = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 1,
  },

  fileFilter: (_request, file, callback) => {
    if (
      file.mimetype !== "application/pdf" ||
      !file.originalname.toLowerCase().endsWith(".pdf")
    ) {
      callback(new AppError(400, "Only PDF files are allowed"));
      return;
    }

    callback(null, true);
  },
});
