import cors from "cors";
import express from "express";
import helmet from "helmet";

import { env } from "./config/env.js";

import { errorHandler } from "./middleware/error-handler.js";

import { healthRouter } from "./routes/health.js";
import { authRouter } from "./routes/auth.js";
import { usersRouter } from "./routes/users.js";
import { booksRouter } from "./routes/books.js";
import { favoritesRouter } from "./routes/favorites.js";
import { ratingsRouter } from "./routes/ratings.js";
import { chatRouter } from "./routes/chat.js";
import { adminRouter } from "./routes/admin.js";

export const app = express();

// Security settings
app.disable("x-powered-by");
app.set("trust proxy", 1);

app.use(helmet());

// CORS configuration
app.use(
  cors({
    origin: env.CLIENT_URLS,
    credentials: true,
  }),
);

// Request body parsing
app.use(
  express.json({
    limit: "1mb",
  }),
);

// Health check
app.use("/api/health", healthRouter);

// API routes
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/users", usersRouter);
app.use("/api/v1/books", booksRouter);
app.use("/api/v1/favorites", favoritesRouter);
app.use("/api/v1/ratings", ratingsRouter);
app.use("/api/v1/chat", chatRouter);
app.use("/api/v1/admin", adminRouter);

// 404 handler
app.use((_request, response) => {
  response.status(404).json({
    success: false,
    message: "Route not found",
  });
});

// Global error handler (must be last)
app.use(errorHandler);
