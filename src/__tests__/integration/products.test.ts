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

let adminToken: string;
let operatorToken: string;
let categoryId: string;
let productId: string;

beforeAll(async () => {
	// Create an admin user directly in the DB
	const admin = await prisma.user.create({
		data: buildUser({ email: "admin-products@test.com", role: "ADMIN" }),
	});
	adminToken = signJWT({
		id: admin.id,
		email: admin.email,
		role: admin.role,
	});

	// Create an operator user directly in the DB
	const operator = await prisma.user.create({
		data: buildUser({ email: "operator-products@test.com", role: "OPERATOR" }),
	});
	operatorToken = signJWT({
		id: operator.id,
		email: operator.email,
		role: operator.role,
	});

	// Create a category for product tests
	const category = await prisma.category.create({
		data: buildCategory({ name: "Products Test Category" }),
	});
	categoryId = category.id;
});

describe("POST /api/products", () => {
	const validProduct = () => ({
		name: "Integration Test Product",
		sku: `INT-SKU-${Date.now()}`,
		stock: 50,
		minStock: 5,
		price: 19.99,
		categoryId,
	});

	it("should return 201 when ADMIN creates a product", async () => {
		const res = await request(app)
			.post("/api/products")
			.set("Authorization", `Bearer ${adminToken}`)
			.send(validProduct());

		expect(res.status).toBe(201);
		expect(res.body.status).toBe("success");
		expect(res.body.data.product).toBeDefined();
		expect(res.body.data.product.name).toBe("Integration Test Product");

		// Store for later tests
		productId = res.body.data.product.id;
	});

	it("should return 403 when OPERATOR tries to create a product", async () => {
		const res = await request(app)
			.post("/api/products")
			.set("Authorization", `Bearer ${operatorToken}`)
			.send(validProduct());

		expect(res.status).toBe(403);
		expect(res.body.status).toBe("fail");
		expect(res.body.message).toContain("Acceso denegado");
	});

	it("should return 400 when body is invalid", async () => {
		const res = await request(app)
			.post("/api/products")
			.set("Authorization", `Bearer ${adminToken}`)
			.send({});

		expect(res.status).toBe(400);
		expect(res.body.status).toBe("fail");
	});
});

describe("GET /api/products", () => {
	it("should return 200 with a list of products", async () => {
		const res = await request(app)
			.get("/api/products")
			.set("Authorization", `Bearer ${adminToken}`);

		expect(res.status).toBe(200);
		expect(res.body.status).toBe("success");
		expect(Array.isArray(res.body.data.products)).toBe(true);
		expect(res.body.data.count).toBeGreaterThanOrEqual(1);
	});
});

describe("GET /api/products/:id", () => {
	it("should return 200 with the product", async () => {
		const res = await request(app)
			.get(`/api/products/${productId}`)
			.set("Authorization", `Bearer ${adminToken}`);

		expect(res.status).toBe(200);
		expect(res.body.status).toBe("success");
		expect(res.body.data.product.id).toBe(productId);
		expect(res.body.data.product.name).toBe("Integration Test Product");
	});

	it("should return 404 when product is not found", async () => {
		const fakeId = "00000000-0000-0000-0000-000000000000";
		const res = await request(app)
			.get(`/api/products/${fakeId}`)
			.set("Authorization", `Bearer ${adminToken}`);

		expect(res.status).toBe(404);
		expect(res.body.status).toBe("fail");
		expect(res.body.message).toBe("Producto no encontrado");
	});
});

describe("PUT /api/products/:id", () => {
	it("should return 200 when ADMIN updates a product", async () => {
		const res = await request(app)
			.put(`/api/products/${productId}`)
			.set("Authorization", `Bearer ${adminToken}`)
			.send({ name: "Updated Product", price: 24.99 });

		expect(res.status).toBe(200);
		expect(res.body.status).toBe("success");
		expect(res.body.data.product.name).toBe("Updated Product");
		expect(res.body.data.product.price).toBe(24.99);
	});
});

describe("DELETE /api/products/:id", () => {
	it("should return 200 when ADMIN deletes a product", async () => {
		// Create a fresh product to delete (no order items referencing it)
		const category = await prisma.category.create({
			data: buildCategory({ name: `Delete-Cat-${Date.now()}` }),
		});
		const productToDelete = await prisma.product.create({
			data: {
				name: "Product To Delete",
				sku: `DEL-SKU-${Date.now()}`,
				stock: 10,
				minStock: 1,
				price: 9.99,
				categoryId: category.id,
			},
		});

		const res = await request(app)
			.delete(`/api/products/${productToDelete.id}`)
			.set("Authorization", `Bearer ${adminToken}`);

		expect(res.status).toBe(200);
		expect(res.body.status).toBe("success");
		expect(res.body.message).toBe("Producto eliminado exitosamente");
	});
});
