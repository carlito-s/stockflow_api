// src/routes/index.ts
import { Router } from "express";
import authRoutes from "./auth.routes.js";

const router = Router();

// ─────────────────────────────────────────────
//  Ruta raíz de la API
// ─────────────────────────────────────────────
router.get("/", (_req, res) => {
	res.json({
		name: "StockFlow API",
		version: "1.0.0",
		description: "Sistema de Gestión de Logística y Despacho",
		endpoints: {
			health: "/health",
			auth: "/api/auth",
			products: "/api/products",
			orders: "/api/orders",
			reports: "/api/reports",
		},
	});
});

// ─────────────────────────────────────────────
//  Montar módulos
// ─────────────────────────────────────────────
router.use("/auth", authRoutes);
// router.use('/products', productRoutes);  // Próximo módulo
// router.use('/orders', orderRoutes);      // Próximo módulo
// router.use('/reports', reportRoutes);    // Próximo módulo

export default router;
