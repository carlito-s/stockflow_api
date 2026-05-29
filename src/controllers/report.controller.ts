import type { Request, Response } from "express";
import { productService } from "../services/product.service.js";
import { catchAsync } from "../utils/catchAsync.js";

/**
 * GET /api/reports/low-stock
 * Lista productos con stock <= minStock (solo ADMIN)
 */
export const lowStock = catchAsync(async (_req: Request, res: Response) => {
	const report = await productService.getLowStock();

	res.status(200).json({
		status: "success",
		data: report,
	});
});
