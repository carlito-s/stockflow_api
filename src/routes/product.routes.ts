import { Router } from "express";
import * as productController from "../controllers/product.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { roleGuard } from "../middlewares/roleGuard.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import {
	createProductSchema,
	updateProductSchema,
	productQuerySchema,
} from "../validators/product.schema.js";

const router = Router();

// Todas las rutas requieren autenticación
router.use(authMiddleware);

/**
 * GET /api/products
 * Listar productos (todos los autenticados)
 * Query params: ?categoryId=uuid&search=text
 */
router.get(
	"/",
	validate(productQuerySchema, "query"), // Valida query params
	productController.getAll,
);

/**
 * GET /api/products/:id
 * Obtener producto específico
 */
router.get("/:id", productController.getById);

/**
 * POST /api/products
 * Crear producto (solo ADMIN)
 */
router.post(
	"/",
	roleGuard(["ADMIN"]),
	validate(createProductSchema),
	productController.create,
);

/**
 * PUT /api/products/:id
 * Actualizar producto (solo ADMIN)
 */
router.put(
	"/:id",
	roleGuard(["ADMIN"]),
	validate(updateProductSchema),
	productController.update,
);

/**
 * DELETE /api/products/:id
 * Eliminar producto (solo ADMIN)
 */
router.delete("/:id", roleGuard(["ADMIN"]), productController.remove);

export default router;
