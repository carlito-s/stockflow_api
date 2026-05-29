import { Router } from "express";
import * as reportController from "../controllers/report.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { roleGuard } from "../middlewares/roleGuard.middleware.js";

const router = Router();

// Todas las rutas de reportes requieren autenticación + ADMIN
router.use(authMiddleware);
router.use(roleGuard(["ADMIN"]));

/**
 * GET /api/reports/low-stock
 * Reporte de productos con bajo stock
 */
router.get("/low-stock", reportController.lowStock);

export default router;
