import { Request, Response, NextFunction } from "express";
import { ApiError } from "../api-error";

type Role = "principal" | "teacher";

// Factory that returns a middleware to guard a specific role
export function roleGuard(...allowedRoles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(ApiError.unauthorized());
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(ApiError.forbidden("Insufficient permissions"));
    }

    next();
  };
}
