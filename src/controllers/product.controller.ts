import type { Request, Response } from "express";
import { productService } from "../services/product.service.js";
import { catchAsync } from "../utils/catchAsync.js";

/**
 * POST /api/products
 * Crea un nuevo producto (solo ADMIN)
 */
export const create = catchAsync(async (req: Request, res: Response) => {
	const product = await productService.create(req.body);

	res.status(201).json({
		status: "success",
		message: "Producto creado exitosamente",
		data: { product },
	});
});

/**
 * GET /api/products
 * Lista productos con filtros (auth requerida)
 * Query params: ?categoryId=uuid&search=text
 */
export const getAll = catchAsync(async (req: Request, res: Response) => {
	// Los query params ya fueron validados por el middleware
	const products = await productService.findAll(req.query as any);

	res.status(200).json({
		status: "success",
		data: {
			count: products.length,
			products,
		},
	});
});

/**
 * GET /api/products/:id
 * Obtiene un producto específico
 */
export const getById = catchAsync(async (req: Request, res: Response) => {
	const product = await productService.findById(req.params.id as string);

	res.status(200).json({
		status: "success",
		data: { product },
	});
});

/**
 * PUT /api/products/:id
 * Actualiza un producto (solo ADMIN)
 */
export const update = catchAsync(async (req: Request, res: Response) => {
	const product = await productService.update(req.params.id as string, req.body);

	res.status(200).json({
		status: "success",
		message: "Producto actualizado exitosamente",
		data: { product },
	});
});

/**
 * DELETE /api/products/:id
 * Elimina un producto (solo ADMIN)
 */
export const remove = catchAsync(async (req: Request, res: Response) => {
	await productService.delete(req.params.id as string);

	res.status(200).json({
		status: "success",
		message: "Producto eliminado exitosamente",
	});
});
