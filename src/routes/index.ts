import { Router } from "express";
import authRoutes from "./auth.routes.js";
import productRoutes from "./product.routes.js";
import reportRoutes from "./report.routes.js";
import orderRoutes from "./order.routes.js"; 

const router = Router();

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

router.use("/auth", authRoutes);
router.use("/products", productRoutes);
router.use("/orders", orderRoutes); 
router.use("/reports", reportRoutes);

export default router;
