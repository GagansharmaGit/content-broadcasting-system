import { Request, Response, NextFunction } from "express";
import { AuthService } from "./auth.service";
import { ApiResponse } from "../../common/api-response";
import { ApiError } from "../../common/api-error";

const authService = new AuthService();

export class AuthController {
  async register(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await authService.register(req.body);
      res.status(201).json(ApiResponse.ok("User registered successfully", user));
    } catch (err) {
      next(err);
    }
  }

  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await authService.login(req.body);
      res.status(200).json(ApiResponse.ok("Login successful", result));
    } catch (err) {
      next(err);
    }
  }

  async refresh(req: Request, res: Response, next: NextFunction) {
    try {
      const { refreshToken } = req.body;
      if (!refreshToken) {
        return next(ApiError.badRequest("Refresh token is required"));
      }
      const tokens = await authService.refreshTokens(refreshToken);
      res.status(200).json(ApiResponse.ok("Tokens refreshed", tokens));
    } catch (err) {
      next(err);
    }
  }

  async logout(req: Request, res: Response, next: NextFunction) {
    try {
      await authService.logout(req.user!.userId);
      res.status(200).json(ApiResponse.ok("Logged out successfully"));
    } catch (err) {
      next(err);
    }
  }
}
