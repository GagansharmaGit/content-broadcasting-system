import { Request, Response, NextFunction } from "express";
import { SchedulingService } from "./scheduling.service";
import { ApiResponse } from "../../common/api-response";

const schedulingService = new SchedulingService();

export class SchedulingController {
  // GET /api/content/live/:teacherId?subject=maths
  async getLiveContent(req: Request, res: Response, next: NextFunction) {
    try {
      const { teacherId } = req.params;
      const { subject } = req.query as { subject?: string };

      const result = await schedulingService.getLiveContent(String(teacherId), subject ? String(subject) : undefined);

      if (!result) {
        return res.status(200).json(ApiResponse.ok("No content available", null));
      }

      res.status(200).json(ApiResponse.ok("Live content fetched", result));
    } catch (err) {
      next(err);
    }
  }
}
