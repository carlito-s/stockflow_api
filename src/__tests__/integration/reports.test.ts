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

beforeAll(async () => {
	// Create an admin user
	const admin = await prisma.user.create({
		data: buildUser({ email: "admin-reports@test.com", role: "ADMIN" }),
	});
	adminToken = signJWT({
		id: admin.id,
		email: admin.email,
		role: admin.role,
	});

	// Create a category
	const category = await prisma.category.create({
		data: buildCategory({ name: "Reports Test Category" }),
	});

	// Create one product that IS low stock (stock <= minStock)
	await prisma.product.create({
		data: {
			name: "Low Stock Item",
			sku: `LOW-SKU-${Date.now()}`,
			stock: 3,
			minStock: 5,
			price: 10.0,
			categoryId: category.id,
		},
	});

	// Create one product that is NOT low stock (stock > minStock)
	await prisma.product.create({
		data: {
			name: "Well Stocked Item",
			sku: `HIGH-SKU-${Date.now()}`,
			stock: 50,
			minStock: 5,
			price: 25.0,
			categoryId: category.id,
		},
	});
});

describe("GET /api/reports/low-stock", () => {
	it("should return 200 with products below minStock", async () => {
		const res = await request(app)
			.get("/api/reports/low-stock")
			.set("Authorization", `Bearer ${adminToken}`);

		expect(res.status).toBe(200);
		expect(res.body.status).toBe("success");
		expect(res.body.data).toBeDefined();
		expect(res.body.data.count).toBeGreaterThanOrEqual(1);
		expect(Array.isArray(res.body.data.products)).toBe(true);

		// Every returned product should have stock <= minStock
		for (const product of res.body.data.products) {
			expect(product.stock).toBeLessThanOrEqual(product.minStock);
		}
	});
});
