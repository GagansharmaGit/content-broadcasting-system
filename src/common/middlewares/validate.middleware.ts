import { Request, Response, NextFunction } from "express";
import { ZodSchema, ZodIssue } from "zod";
import { ApiError } from "../api-error";

// Validates req.body against a Zod schema and throws on failure
export function validate(schema: ZodSchema) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      const message = result.error.issues
        .map((e: ZodIssue) => `${e.path.map(String).join(".")}: ${e.message}`)
        .join(", ");
      return next(ApiError.badRequest(message));
    }

    req.body = result.data;
    next();
  };
}
