import { Request, Response, NextFunction } from "express";
import { logger } from "../../utils/logger";

// Logs method, URL, status code, and response time for every request
export function requestInterceptor(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const start = Date.now();

  res.on("finish", () => {
    const duration = Date.now() - start;
    logger.info(
      `${req.method} ${req.originalUrl} ${res.statusCode} - ${duration}ms`
    );
  });

  next();
}
