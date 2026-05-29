import prisma from "../config/prisma.js";
import { AppError } from "../utils/AppError.js";
import type {
	CreateOrderDTO,
	UpdateOrderStatusDTO,
} from "../validators/order.schema.js";

class OrderService {
	/**
	 * Crea un nuevo pedido de forma transaccional.
	 *
	 * Flujo crítico:
	 * 1. Verifica que todos los productos existan
	 * 2. Valida stock suficiente para cada item
	 * 3. Descuenta stock de cada producto
	 * 4. Crea el Order + OrderItems con precio histórico congelado
	 *
	 * Si CUALQUIER paso falla, la transacción hace ROLLBACK automáticamente.
	 */
	async create(operatorId: string, data: CreateOrderDTO) {
		return prisma.$transaction(async (tx) => {
			// ── 1. Obtener productos solicitados ──────────────────
			const productIds = data.items.map((i) => i.productId);
			const products = await tx.product.findMany({
				where: { id: { in: productIds } },
			});

			// Validar que todos los productos existan
			if (products.length !== productIds.length) {
				const foundIds = new Set(products.map((p) => p.id));
				const missingIds = productIds.filter((id) => !foundIds.has(id));
				throw new AppError(
					`Productos no encontrados: ${missingIds.join(", ")}`,
					404,
				);
			}

			// Crear mapa para acceso rápido
			const productMap = new Map(products.map((p) => [p.id, p]));

			// ── 2. Validar stock suficiente ───────────────────────
			for (const item of data.items) {
				const product = productMap.get(item.productId)!;
				if (product.stock < item.quantity) {
					throw new AppError(
						`Stock insuficiente para "${product.name}" (SKU: ${product.sku}). ` +
							`Disponible: ${product.stock}, Solicitado: ${item.quantity}`,
						400,
					);
				}
			}

			// ── 3. Descontar stock de cada producto ───────────────
			for (const item of data.items) {
				await tx.product.update({
					where: { id: item.productId },
					data: { stock: { decrement: item.quantity } },
				});
			}

			// ── 4. Crear Order + OrderItems ───────────────────────
			const order = await tx.order.create({
				data: {
					operatorId,
					status: "PENDING",
					items: {
						create: data.items.map((item) => {
							const product = productMap.get(item.productId)!;
							return {
								productId: item.productId,
								quantity: item.quantity,
								priceAtOrder: product.price, // ⭐ Precio histórico congelado
							};
						}),
					},
				},
				include: {
					items: {
						include: {
							product: {
								select: { id: true, name: true, sku: true },
							},
						},
					},
					operator: {
						select: { id: true, email: true, role: true },
					},
				},
			});

			return order;
		});
	}

	/**
	 * Obtiene un pedido por ID con todos sus detalles.
	 */
	async findById(id: string) {
		const order = await prisma.order.findUnique({
			where: { id },
			include: {
				items: {
					include: {
						product: {
							select: {
								id: true,
								name: true,
								sku: true,
								categoryId: true,
							},
						},
					},
				},
				operator: {
					select: { id: true, email: true, role: true },
				},
			},
		});

		if (!order) {
			throw new AppError("Pedido no encontrado", 404);
		}

		return order;
	}

	/**
	 * Actualiza el estado de un pedido.
	 *
	 * Transiciones válidas:
	 * - PENDING → DISPATCHED (pedido sale del almacén)
	 * - PENDING → CANCELLED (se reintegra el stock)
	 *
	 * Si el pedido se cancela, se ejecuta transacción para reintegrar stock.
	 */
	async updateStatus(id: string, data: UpdateOrderStatusDTO) {
		// Si es CANCELLED, necesitamos transacción para reintegrar stock
		if (data.status === "CANCELLED") {
			return this.cancelOrder(id);
		}

		// DISPATCHED no requiere transacción (no hay cambios de stock)
		return this.dispatchOrder(id);
	}

	/**
	 * Despacha un pedido (PENDING → DISPATCHED)
	 */
	private async dispatchOrder(id: string) {
		const order = await prisma.order.findUnique({
			where: { id },
			select: { status: true },
		});

		if (!order) {
			throw new AppError("Pedido no encontrado", 404);
		}

		if (order.status !== "PENDING") {
			throw new AppError(
				`No se puede despachar un pedido en estado ${order.status}. ` +
					`Solo los pedidos PENDING pueden ser despachados.`,
				400,
			);
		}

		const updated = await prisma.order.update({
			where: { id },
			data: { status: "DISPATCHED" },
			include: {
				items: {
					include: {
						product: { select: { id: true, name: true, sku: true } },
					},
				},
				operator: { select: { id: true, email: true, role: true } },
			},
		});

		return updated;
	}

	/**
	 * Cancela un pedido y reintegra el stock (transaccional).
	 *
	 * Flujo:
	 * 1. Verifica que el pedido exista y esté en PENDING
	 * 2. Reintegra el stock de cada producto (increment)
	 * 3. Actualiza el estado a CANCELLED
	 */
	private async cancelOrder(id: string) {
		return prisma.$transaction(async (tx) => {
			// 1. Obtener pedido con sus items
			const order = await tx.order.findUnique({
				where: { id },
				include: { items: true },
			});

			if (!order) {
				throw new AppError("Pedido no encontrado", 404);
			}

			if (order.status !== "PENDING") {
				throw new AppError(
					`No se puede cancelar un pedido en estado ${order.status}. ` +
						`Solo los pedidos PENDING pueden ser cancelados.`,
					400,
				);
			}

			// 2. Reintegrar stock de cada producto
			for (const item of order.items) {
				await tx.product.update({
					where: { id: item.productId },
					data: { stock: { increment: item.quantity } },
				});
			}

			// 3. Actualizar estado a CANCELLED
			const updated = await tx.order.update({
				where: { id },
				data: { status: "CANCELLED" },
				include: {
					items: {
						include: {
							product: { select: { id: true, name: true, sku: true } },
						},
					},
					operator: { select: { id: true, email: true, role: true } },
				},
			});

			return updated;
		});
	}

	/**
	 * Lista pedidos del operador autenticado (o todos si es ADMIN).
	 * Opcionalmente filtra por estado.
	 */
	async findAll(operatorId: string, userRole: string, status?: string) {
		const where: any = {};

		// Si es OPERATOR, solo ve sus propios pedidos
		if (userRole === "OPERATOR") {
			where.operatorId = operatorId;
		}

		// Filtro opcional por estado
		if (status && ["PENDING", "DISPATCHED", "CANCELLED"].includes(status)) {
			where.status = status;
		}

		const orders = await prisma.order.findMany({
			where,
			include: {
				items: {
					include: {
						product: { select: { id: true, name: true, sku: true } },
					},
				},
				operator: { select: { id: true, email: true, role: true } },
			},
			orderBy: { createdAt: "desc" },
		});

		return orders;
	}
}

export const orderService = new OrderService();
