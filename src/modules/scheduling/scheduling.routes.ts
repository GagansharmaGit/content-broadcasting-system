import { Router } from "express";
import { SchedulingController } from "./scheduling.controller";

const router = Router();
const ctrl = new SchedulingController();

/**
 * @openapi
 * tags:
 *   name: Broadcasting
 *   description: Public content broadcasting endpoints (no auth required)
 */

/**
 * @openapi
 * /api/content/live/{teacherId}:
 *   get:
 *     tags: [Broadcasting]
 *     summary: Get the currently active content for a teacher
 *     parameters:
 *       - in: path
 *         name: teacherId
 *         required: true
 *         schema: { type: string }
 *         description: UUID of the teacher
 *       - in: query
 *         name: subject
 *         required: false
 *         schema: { type: string }
 *         description: Filter by subject (e.g. maths, science)
 *     responses:
 *       200:
 *         description: Active content item or "No content available" message
 */
router.get("/:teacherId", ctrl.getLiveContent.bind(ctrl));

export default router;
