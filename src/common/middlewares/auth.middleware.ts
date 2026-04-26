import { Request, Response, NextFunction } from "express";
import { verifyAccessToken } from "../../utils/jwt.util";
import { ApiError } from "../api-error";

// Attaches decoded JWT payload to req.user
export function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next(ApiError.unauthorized("Authorization header missing"));
  }

  const token = authHeader.split(" ")[1];
  const payload = verifyAccessToken(token);
  req.user = payload;
  next();
}
