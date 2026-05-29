import type { Request, Response } from "express";
import { orderService } from "../services/order.service.js";
import { catchAsync } from "../utils/catchAsync.js";

/**
 * POST /api/orders
 * Crea un nuevo pedido (transaccional)
 */
export const create = catchAsync(async (req: Request, res: Response) => {
	// req.user viene del authMiddleware
	const operatorId = req.user!.id;
	const order = await orderService.create(operatorId, req.body);

	res.status(201).json({
		status: "success",
		message: "Pedido creado exitosamente. Stock actualizado.",
		data: { order },
	});
});

/**
 * GET /api/orders
 * Lista pedidos (filtrado por operador si es OPERATOR)
 * Query params: ?status=PENDING|DISPATCHED|CANCELLED
 */
export const getAll = catchAsync(async (req: Request, res: Response) => {
	const { id, role } = req.user!;
	const status = req.query.status as string | undefined;

	const orders = await orderService.findAll(id, role, status);

	res.status(200).json({
		status: "success",
		data: {
			count: orders.length,
			orders,
		},
	});
});

/**
 * GET /api/orders/:id
 * Obtiene detalle de un pedido específico
 */
export const getById = catchAsync(async (req: Request, res: Response) => {
	const order = await orderService.findById(req.params.id as string);

	res.status(200).json({
		status: "success",
		data: { order },
	});
});

/**
 * PATCH /api/orders/:id/status
 * Actualiza el estado del pedido (DISPATCHED o CANCELLED)
 */
export const updateStatus = catchAsync(async (req: Request, res: Response) => {
	const order = await orderService.updateStatus(req.params.id as string, req.body);

	const actionMessage =
		order.status === "CANCELLED"
			? "Pedido cancelado. Stock reintegrado."
			: "Pedido despachado exitosamente.";

	res.status(200).json({
		status: "success",
		message: actionMessage,
		data: { order },
	});
});
