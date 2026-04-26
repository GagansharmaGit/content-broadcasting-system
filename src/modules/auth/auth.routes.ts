import { Router } from "express";
import { AuthController } from "./auth.controller";
import { validate } from "../../common/middlewares/validate.middleware";
import { authMiddleware } from "../../common/middlewares/auth.middleware";
import { registerDto, loginDto, refreshTokenDto } from "./dto/auth.dto";

const router = Router();
const ctrl = new AuthController();

/**
 * @openapi
 * tags:
 *   name: Auth
 *   description: Authentication endpoints
 */

/**
 * @openapi
 * /api/auth/register:
 *   post:
 *     tags: [Auth]
 *     summary: Register a new user
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, password]
 *             properties:
 *               name: { type: string }
 *               email: { type: string }
 *               password: { type: string }
 *               role: { type: string, enum: [principal, teacher] }
 *     responses:
 *       201: { description: User registered }
 *       409: { description: Email already exists }
 */
router.post("/register", validate(registerDto), ctrl.register.bind(ctrl));

/**
 * @openapi
 * /api/auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Login and receive access + refresh tokens
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string }
 *               password: { type: string }
 *     responses:
 *       200: { description: Tokens returned }
 *       401: { description: Invalid credentials }
 */
router.post("/login", validate(loginDto), ctrl.login.bind(ctrl));

/**
 * @openapi
 * /api/auth/refresh:
 *   post:
 *     tags: [Auth]
 *     summary: Rotate tokens using a valid refresh token
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [refreshToken]
 *             properties:
 *               refreshToken: { type: string }
 *     responses:
 *       200: { description: New token pair issued }
 *       401: { description: Invalid refresh token }
 */
router.post("/refresh", validate(refreshTokenDto), ctrl.refresh.bind(ctrl));

/**
 * @openapi
 * /api/auth/logout:
 *   post:
 *     tags: [Auth]
 *     summary: Logout and invalidate refresh token
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200: { description: Logged out }
 */
router.post("/logout", authMiddleware, ctrl.logout.bind(ctrl));

export default router;
