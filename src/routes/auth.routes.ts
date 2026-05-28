// src/routes/auth.routes.ts
import { Router } from "express";
import * as authController from "../controllers/auth.controller.js";
import { validate } from "../middlewares/validate.middleware.js";
import { registerSchema, loginSchema } from "../validators/auth.schema.js";

const router = Router();

/**
 * POST /api/auth/register
 * Registro público de usuarios
 */
router.post("/register", validate(registerSchema), authController.register);

/**
 * POST /api/auth/login
 * Login público - retorna JWT
 */
router.post("/login", validate(loginSchema), authController.login);

export default router;
