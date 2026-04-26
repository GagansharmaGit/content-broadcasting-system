import { Router } from "express";
import { ContentController } from "./content.controller";
import { authMiddleware } from "../../common/middlewares/auth.middleware";
import { roleGuard } from "../../common/middlewares/rbac.middleware";
import { upload } from "../upload/upload.service";

const router = Router();
const ctrl = new ContentController();

/**
 * @openapi
 * tags:
 *   name: Content
 *   description: Content management (teacher and principal actions)
 */

/**
 * @openapi
 * /api/content/upload:
 *   post:
 *     tags: [Content]
 *     summary: Upload content (teacher only)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [title, subject, file]
 *             properties:
 *               title: { type: string }
 *               subject: { type: string }
 *               description: { type: string }
 *               startTime: { type: string, format: date-time }
 *               endTime: { type: string, format: date-time }
 *               rotationDuration: { type: integer }
 *               file: { type: string, format: binary }
 *     responses:
 *       201: { description: Content uploaded }
 */
router.post(
  "/upload",
  authMiddleware,
  roleGuard("teacher"),
  upload.single("file"),
  ctrl.upload.bind(ctrl)
);

/**
 * @openapi
 * /api/content/my:
 *   get:
 *     tags: [Content]
 *     summary: Get teacher's own uploaded content
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 10 }
 *     responses:
 *       200: { description: Paginated list of teacher content }
 */
router.get("/my", authMiddleware, roleGuard("teacher"), ctrl.getMyContent.bind(ctrl));

/**
 * @openapi
 * /api/content/all:
 *   get:
 *     tags: [Content]
 *     summary: Get all content (principal only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 10 }
 *     responses:
 *       200: { description: Paginated list of all content }
 */
router.get("/all", authMiddleware, roleGuard("principal"), ctrl.getAllContent.bind(ctrl));

/**
 * @openapi
 * /api/content/pending:
 *   get:
 *     tags: [Content]
 *     summary: Get pending content (principal only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 10 }
 *     responses:
 *       200: { description: Paginated list of pending content }
 */
router.get("/pending", authMiddleware, roleGuard("principal"), ctrl.getPendingContent.bind(ctrl));

/**
 * @openapi
 * /api/content/{id}/approve:
 *   put:
 *     tags: [Content]
 *     summary: Approve content (principal only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Content approved }
 */
router.put("/:id/approve", authMiddleware, roleGuard("principal"), ctrl.approve.bind(ctrl));

/**
 * @openapi
 * /api/content/{id}/reject:
 *   put:
 *     tags: [Content]
 *     summary: Reject content with reason (principal only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [reason]
 *             properties:
 *               reason: { type: string }
 *     responses:
 *       200: { description: Content rejected }
 */
router.put("/:id/reject", authMiddleware, roleGuard("principal"), ctrl.reject.bind(ctrl));

export default router;
