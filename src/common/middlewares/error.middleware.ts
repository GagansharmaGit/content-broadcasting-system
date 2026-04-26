import { Request, Response, NextFunction } from "express";
import { ApiError } from "../api-error";
import { logger } from "../../utils/logger";

// Centralised error handler - must be registered last in Express
export function errorMiddleware(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof ApiError && err.isOperational) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
    return;
  }

  // Unexpected errors are logged and a generic message is returned
  logger.error(err);
  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
}
