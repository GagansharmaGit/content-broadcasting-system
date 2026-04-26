import { Request, Response, NextFunction } from "express";
import { ContentService } from "./content.service";
import { ApiResponse } from "../../common/api-response";
import { ApiError } from "../../common/api-error";
import { ZodIssue } from "zod";
import { rejectContentDto, uploadContentDto } from "./dto/content.dto";
import { parsePagination } from "../../utils/pagination.util";

const contentService = new ContentService();

export class ContentController {
  // POST /api/content/upload — teacher uploads content
  async upload(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.file) {
        return next(ApiError.badRequest("File is required"));
      }

      const parsed = uploadContentDto.safeParse(req.body);
      if (!parsed.success) {
        const msg = parsed.error.issues.map((e: ZodIssue) => `${e.path.map(String).join(".")}: ${e.message}`).join(", ");
        return next(ApiError.badRequest(msg));
      }

      const result = await contentService.upload(parsed.data, req.file, req.user!.userId);
      res.status(201).json(ApiResponse.ok("Content uploaded successfully", result));
    } catch (err) {
      next(err);
    }
  }

  // GET /api/content/my — teacher views their own uploads
  async getMyContent(req: Request, res: Response, next: NextFunction) {
    try {
      const pagination = parsePagination(req.query);
      const items = await contentService.getMyContent(req.user!.userId, pagination);
      res.status(200).json(ApiResponse.ok("Content fetched", items));
    } catch (err) {
      next(err);
    }
  }

  // GET /api/content/all — principal views all content
  async getAllContent(req: Request, res: Response, next: NextFunction) {
    try {
      const pagination = parsePagination(req.query);
      const items = await contentService.getAllContent(pagination);
      res.status(200).json(ApiResponse.ok("All content fetched", items));
    } catch (err) {
      next(err);
    }
  }

  // GET /api/content/pending — principal views pending content
  async getPendingContent(req: Request, res: Response, next: NextFunction) {
    try {
      const pagination = parsePagination(req.query);
      const items = await contentService.getPendingContent(pagination);
      res.status(200).json(ApiResponse.ok("Pending content fetched", items));
    } catch (err) {
      next(err);
    }
  }

  // PUT /api/content/:id/approve — principal approves
  async approve(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await contentService.approve(String(req.params.id), req.user!.userId);
      res.status(200).json(ApiResponse.ok("Content approved", result));
    } catch (err) {
      next(err);
    }
  }

  // PUT /api/content/:id/reject — principal rejects with reason
  async reject(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = rejectContentDto.safeParse(req.body);
      if (!parsed.success) {
        return next(ApiError.badRequest("Rejection reason is required"));
      }
      const result = await contentService.reject(String(req.params.id), parsed.data, req.user!.userId);
      res.status(200).json(ApiResponse.ok("Content rejected", result));
    } catch (err) {
      next(err);
    }
  }
}
