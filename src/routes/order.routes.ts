import { Router } from "express";
import * as orderController from "../controllers/order.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { roleGuard } from "../middlewares/roleGuard.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import {
	createOrderSchema,
	updateOrderStatusSchema,
} from "../validators/order.schema.js";

const router = Router();

// Todas las rutas de pedidos requieren autenticación
// Acceso permitido para ADMIN y OPERATOR
router.use(authMiddleware);
router.use(roleGuard(["ADMIN", "OPERATOR"]));

/**
 * POST /api/orders
 * Crear nuevo pedido (transaccional)
 */
router.post("/", validate(createOrderSchema), orderController.create);

/**
 * GET /api/orders
 * Listar pedidos (filtrado por status opcional)
 */
router.get("/", orderController.getAll);

/**
 * GET /api/orders/:id
 * Obtener detalle de pedido
 */
router.get("/:id", orderController.getById);

/**
 * PATCH /api/orders/:id/status
 * Actualizar estado del pedido
 */
router.patch(
	"/:id/status",
	validate(updateOrderStatusSchema),
	orderController.updateStatus,
);

export default router;
