import { bootstrapTest } from "../utils/setup.js";
import request from "supertest";
import { signJWT } from "../../utils/jwt.js";
import { buildUser, buildCategory } from "../utils/factories.js";
import type { Express } from "express";
import { PrismaClient } from "@prisma/client";

let app: Express;
let prisma: PrismaClient;

beforeAll(async () => {
	const ctx = await bootstrapTest();
	app = ctx.app;
	prisma = ctx.prisma;
});

let operatorToken: string;
let operatorId: string;
let productId: string;
let productPrice: number;
let orderId: string;

beforeAll(async () => {
	// Create an operator user
	const operator = await prisma.user.create({
		data: buildUser({ email: "operator-orders@test.com", role: "OPERATOR" }),
	});
	operatorId = operator.id;
	operatorToken = signJWT({
		id: operator.id,
		email: operator.email,
		role: operator.role,
	});

	// Create a category
	const category = await prisma.category.create({
		data: buildCategory({ name: "Orders Test Category" }),
	});

	// Create a product with enough stock
	const product = await prisma.product.create({
		data: {
			name: "Orders Test Product",
			sku: `ORD-SKU-${Date.now()}`,
			stock: 10,
			minStock: 2,
			price: 15.5,
			categoryId: category.id,
		},
	});
	productId = product.id;
	productPrice = product.price;
});

describe("POST /api/orders", () => {
	it("should return 201 with order and items", async () => {
		const res = await request(app)
			.post("/api/orders")
			.set("Authorization", `Bearer ${operatorToken}`)
			.send({
				items: [{ productId, quantity: 2 }],
			});

		expect(res.status).toBe(201);
		expect(res.body.status).toBe("success");
		expect(res.body.message).toBe("Pedido creado exitosamente. Stock actualizado.");
		expect(res.body.data.order).toBeDefined();
		expect(res.body.data.order.status).toBe("PENDING");
		expect(res.body.data.order.operatorId).toBe(operatorId);
		expect(res.body.data.order.items).toHaveLength(1);
		expect(res.body.data.order.items[0].productId).toBe(productId);
		expect(res.body.data.order.items[0].quantity).toBe(2);
		expect(res.body.data.order.items[0].priceAtOrder).toBe(productPrice);

		// Store for subsequent tests
		orderId = res.body.data.order.id;
	});

	it("should return 400 when stock is insufficient", async () => {
		// Request more stock than available
		const res = await request(app)
			.post("/api/orders")
			.set("Authorization", `Bearer ${operatorToken}`)
			.send({
				items: [{ productId, quantity: 999 }],
			});

		expect(res.status).toBe(400);
		expect(res.body.status).toBe("fail");
		expect(res.body.message).toContain("Stock insuficiente");
	});
});

describe("GET /api/orders", () => {
	it("should return 200 with order list", async () => {
		const res = await request(app)
			.get("/api/orders")
			.set("Authorization", `Bearer ${operatorToken}`);

		expect(res.status).toBe(200);
		expect(res.body.status).toBe("success");
		expect(Array.isArray(res.body.data.orders)).toBe(true);
		expect(res.body.data.count).toBeGreaterThanOrEqual(1);
	});
});

describe("GET /api/orders/:id", () => {
	it("should return 200 with order detail", async () => {
		const res = await request(app)
			.get(`/api/orders/${orderId}`)
			.set("Authorization", `Bearer ${operatorToken}`);

		expect(res.status).toBe(200);
		expect(res.body.status).toBe("success");
		expect(res.body.data.order.id).toBe(orderId);
		expect(res.body.data.order.items).toBeDefined();
	});
});

describe("PATCH /api/orders/:id/status", () => {
	it("should return 200 when dispatching a PENDING order", async () => {
		const res = await request(app)
			.patch(`/api/orders/${orderId}/status`)
			.set("Authorization", `Bearer ${operatorToken}`)
			.send({ status: "DISPATCHED" });

		expect(res.status).toBe(200);
		expect(res.body.status).toBe("success");
		expect(res.body.data.order.status).toBe("DISPATCHED");
	});

	it("should return 200 when cancelling a PENDING order", async () => {
		// Create a fresh PENDING order for cancel test
		const createRes = await request(app)
			.post("/api/orders")
			.set("Authorization", `Bearer ${operatorToken}`)
			.send({
				items: [{ productId, quantity: 1 }],
			});
		const newOrderId = createRes.body.data.order.id;

		const res = await request(app)
			.patch(`/api/orders/${newOrderId}/status`)
			.set("Authorization", `Bearer ${operatorToken}`)
			.send({ status: "CANCELLED" });

		expect(res.status).toBe(200);
		expect(res.body.status).toBe("success");
		expect(res.body.data.order.status).toBe("CANCELLED");
	});

	it("should return 400 when trying to dispatch a CANCELLED order", async () => {
		// Create a PENDING order, cancel it, then try to dispatch
		const createRes = await request(app)
			.post("/api/orders")
			.set("Authorization", `Bearer ${operatorToken}`)
			.send({
				items: [{ productId, quantity: 1 }],
			});
		const newOrderId = createRes.body.data.order.id;

		// Cancel first
		await request(app)
			.patch(`/api/orders/${newOrderId}/status`)
			.set("Authorization", `Bearer ${operatorToken}`)
			.send({ status: "CANCELLED" });

		// Try to dispatch — should fail
		const res = await request(app)
			.patch(`/api/orders/${newOrderId}/status`)
			.set("Authorization", `Bearer ${operatorToken}`)
			.send({ status: "DISPATCHED" });

		expect(res.status).toBe(400);
		expect(res.body.status).toBe("fail");
		expect(res.body.message).toContain("No se puede despachar");
	});
});
