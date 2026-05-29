import { bootstrapTest } from "../utils/setup.js";
import request from "supertest";
import type { Express } from "express";

let app: Express;

beforeAll(async () => {
	const ctx = await bootstrapTest();
	app = ctx.app;
});

describe("GET /health", () => {
	it("should return 200 with status OK", async () => {
		const res = await request(app).get("/health");

		expect(res.status).toBe(200);
		expect(res.body.status).toBe("OK");
		expect(res.body.message).toBe("StockFlow API is running");
		expect(res.body.timestamp).toBeDefined();
	});
});
