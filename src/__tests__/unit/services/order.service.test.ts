import { jest } from "@jest/globals";

// ---------------------------------------------------------------------------
// Mocks — MUST be before imports (hoisted by Jest transform)
// ---------------------------------------------------------------------------

jest.mock("../../../config/prisma.js", () => ({
	__esModule: true,
	default: {
		product: {
			findMany: jest.fn(),
			findUnique: jest.fn(),
			update: jest.fn(),
		},
		order: {
			findUnique: jest.fn(),
			create: jest.fn(),
			update: jest.fn(),
		},
		$transaction: jest.fn(),
	},
}));

// ---------------------------------------------------------------------------
// Imports (prisma is now the mocked version)
// ---------------------------------------------------------------------------

import { orderService } from "../../../services/order.service.js";
import prisma from "../../../config/prisma.js";
import { AppError } from "../../../utils/AppError.js";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Make $transaction execute the callback with `prisma` as the tx object. */
function mockTransaction() {
	(prisma.$transaction as jest.Mock).mockImplementation(
		async (fn: (tx: typeof prisma) => unknown) => fn(prisma),
	);
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("OrderService", () => {
	beforeEach(() => {
		jest.clearAllMocks();
	});

	const mockProducts = [
		{
			id: "prod-1",
			name: "Widget A",
			sku: "WGT-A",
			stock: 10,
			minStock: 3,
			price: 25.0,
			categoryId: "cat-1",
			createdAt: new Date("2025-01-01"),
			updatedAt: new Date("2025-01-01"),
		},
		{
			id: "prod-2",
			name: "Widget B",
			sku: "WGT-B",
			stock: 5,
			minStock: 2,
			price: 50.0,
			categoryId: "cat-1",
			createdAt: new Date("2025-01-01"),
			updatedAt: new Date("2025-01-01"),
		},
	];

	const createData = {
		items: [
			{ productId: "prod-1", quantity: 2 },
			{ productId: "prod-2", quantity: 1 },
		],
	};

	const mockOrder = {
		id: "order-1",
		operatorId: "op-1",
		status: "PENDING",
		createdAt: new Date("2025-01-01"),
		updatedAt: new Date("2025-01-01"),
		items: [
			{
				id: "oi-1",
				orderId: "order-1",
				productId: "prod-1",
				quantity: 2,
				priceAtOrder: 25.0,
				product: { id: "prod-1", name: "Widget A", sku: "WGT-A" },
			},
			{
				id: "oi-2",
				orderId: "order-1",
				productId: "prod-2",
				quantity: 1,
				priceAtOrder: 50.0,
				product: { id: "prod-2", name: "Widget B", sku: "WGT-B" },
			},
		],
		operator: { id: "op-1", email: "op@example.com", role: "OPERATOR" },
	};

	// -----------------------------------------------------------------------
	// create()
	// -----------------------------------------------------------------------

	describe("create()", () => {
		it("should create an order successfully with sufficient stock", async () => {
			mockTransaction();
			(prisma.product.findMany as jest.Mock).mockResolvedValue(mockProducts);
			(prisma.order.create as jest.Mock).mockResolvedValue(mockOrder);

			const result = await orderService.create("op-1", createData);

			expect(result).toEqual(mockOrder);
			expect(prisma.product.findMany).toHaveBeenCalledWith({
				where: { id: { in: ["prod-1", "prod-2"] } },
			});
			expect(prisma.product.update).toHaveBeenCalledTimes(2);
			expect(prisma.product.update).toHaveBeenNthCalledWith(1, {
				where: { id: "prod-1" },
				data: { stock: { decrement: 2 } },
			});
			expect(prisma.product.update).toHaveBeenNthCalledWith(2, {
				where: { id: "prod-2" },
				data: { stock: { decrement: 1 } },
			});
			expect(prisma.order.create).toHaveBeenCalledWith({
				data: {
					operatorId: "op-1",
					status: "PENDING",
					items: {
						create: [
							{
								productId: "prod-1",
								quantity: 2,
								priceAtOrder: 25.0,
							},
							{
								productId: "prod-2",
								quantity: 1,
								priceAtOrder: 50.0,
							},
						],
					},
				},
				include: {
					items: {
						include: {
							product: { select: { id: true, name: true, sku: true } },
						},
					},
					operator: { select: { id: true, email: true, role: true } },
				},
			});
		});

		it("should throw AppError(400) when stock is insufficient", async () => {
			mockTransaction();
			const lowStockProducts = [
				{ ...mockProducts[0], stock: 1 }, // only 1 in stock, but 2 requested
				mockProducts[1],
			];
			(prisma.product.findMany as jest.Mock).mockResolvedValue(
				lowStockProducts,
			);

			await expect(
				orderService.create("op-1", createData),
			).rejects.toMatchObject({
				statusCode: 400,
				message: expect.stringContaining("Stock insuficiente"),
			});
		});

		it("should throw AppError(404) when a product is not found", async () => {
			mockTransaction();
			// Only 1 product returned when 2 were requested
			(prisma.product.findMany as jest.Mock).mockResolvedValue([
				mockProducts[0],
			]);

			await expect(
				orderService.create("op-1", createData),
			).rejects.toMatchObject({
				statusCode: 404,
				message: expect.stringContaining("Productos no encontrados"),
			});
		});
	});

	// -----------------------------------------------------------------------
	// updateStatus()
	// -----------------------------------------------------------------------

	describe("updateStatus()", () => {
		// -- DISPATCHED ----------------------------------------------------

		describe("→ DISPATCHED", () => {
			const dispatchData = { status: "DISPATCHED" as const };

			const dispatchedOrder = {
				...mockOrder,
				status: "DISPATCHED",
			};

			it("should dispatch a PENDING order successfully", async () => {
				(prisma.order.findUnique as jest.Mock).mockResolvedValue({
					status: "PENDING",
				});
				(prisma.order.update as jest.Mock).mockResolvedValue(dispatchedOrder);

				const result = await orderService.updateStatus(
					"order-1",
					dispatchData,
				);

				expect(result).toEqual(dispatchedOrder);
				expect(prisma.order.findUnique).toHaveBeenCalledWith({
					where: { id: "order-1" },
					select: { status: true },
				});
				expect(prisma.order.update).toHaveBeenCalledWith({
					where: { id: "order-1" },
					data: { status: "DISPATCHED" },
					include: {
						items: {
							include: {
								product: {
									select: { id: true, name: true, sku: true },
								},
							},
						},
						operator: { select: { id: true, email: true, role: true } },
					},
				});
			});

			it("should throw AppError(404) when order does not exist", async () => {
				(prisma.order.findUnique as jest.Mock).mockResolvedValue(null);

				await expect(
					orderService.updateStatus("nonexistent-id", dispatchData),
				).rejects.toMatchObject({
					statusCode: 404,
					message: "Pedido no encontrado",
				});
			});
		});

		// -- CANCELLED -----------------------------------------------------

		describe("→ CANCELLED", () => {
			const cancelData = { status: "CANCELLED" as const };

			const mockOrderWithItems = {
				...mockOrder,
				items: [
					{
						id: "oi-1",
						orderId: "order-1",
						productId: "prod-1",
						quantity: 2,
						priceAtOrder: 25.0,
					},
					{
						id: "oi-2",
						orderId: "order-1",
						productId: "prod-2",
						quantity: 1,
						priceAtOrder: 50.0,
					},
				],
			};

			const cancelledOrder = {
				...mockOrder,
				status: "CANCELLED",
			};

			it("should cancel a PENDING order and restore stock", async () => {
				mockTransaction();
				(prisma.order.findUnique as jest.Mock).mockResolvedValue(
					mockOrderWithItems,
				);
				(prisma.product.update as jest.Mock).mockResolvedValue(undefined);
				(prisma.order.update as jest.Mock).mockResolvedValue(cancelledOrder);

				const result = await orderService.updateStatus(
					"order-1",
					cancelData,
				);

				expect(result).toEqual(cancelledOrder);
				// Stock restored for each item
				expect(prisma.product.update).toHaveBeenCalledTimes(2);
				expect(prisma.product.update).toHaveBeenNthCalledWith(1, {
					where: { id: "prod-1" },
					data: { stock: { increment: 2 } },
				});
				expect(prisma.product.update).toHaveBeenNthCalledWith(2, {
					where: { id: "prod-2" },
					data: { stock: { increment: 1 } },
				});
				// Status updated
				expect(prisma.order.update).toHaveBeenCalledWith(
					expect.objectContaining({
						where: { id: "order-1" },
						data: { status: "CANCELLED" },
					}),
				);
			});

			it("should throw AppError(400) when trying to cancel a DISPATCHED order", async () => {
				mockTransaction();
				(prisma.order.findUnique as jest.Mock).mockResolvedValue({
					...mockOrderWithItems,
					status: "DISPATCHED",
				});

				await expect(
					orderService.updateStatus("order-1", cancelData),
				).rejects.toMatchObject({
					statusCode: 400,
					message: expect.stringContaining("No se puede cancelar"),
				});
			});
		});
	});
});
