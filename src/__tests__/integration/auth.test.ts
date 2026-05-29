import { bootstrapTest } from "../utils/setup.js";
import request from "supertest";
import type { Express } from "express";

let app: Express;

beforeAll(async () => {
	const ctx = await bootstrapTest();
	app = ctx.app;
});

describe("POST /api/auth/register", () => {
	const validUser = {
		email: "newuser@test.com",
		password: "TestPass123",
		role: "OPERATOR",
	};

	it("should return 201 with user data on successful registration", async () => {
		const res = await request(app).post("/api/auth/register").send(validUser);

		expect(res.status).toBe(201);
		expect(res.body.status).toBe("success");
		expect(res.body.message).toBe("Usuario registrado exitosamente");
		expect(res.body.data.user).toBeDefined();
		expect(res.body.data.user.email).toBe(validUser.email);
		expect(res.body.data.user.role).toBe(validUser.role);
		expect(res.body.data.user.id).toBeDefined();
		expect(res.body.data.user.password).toBeUndefined();
	});

	it("should return 409 when registering with a duplicate email", async () => {
		// First registration — same email as above but different password to avoid unique email conflict
		await request(app).post("/api/auth/register").send(validUser);

		// Second registration with the same email
		const res = await request(app).post("/api/auth/register").send(validUser);

		expect(res.status).toBe(409);
		expect(res.body.status).toBe("fail");
		expect(res.body.message).toBe("El email ya está registrado");
	});
});

describe("POST /api/auth/login", () => {
	const credentials = {
		email: "loginuser@test.com",
		password: "SecurePass1",
	};

	beforeAll(async () => {
		// Seed a user via the register endpoint so the password is properly hashed
		await request(app).post("/api/auth/register").send({
			...credentials,
			role: "OPERATOR",
		});
	});

	it("should return 200 with token and user on successful login", async () => {
		const res = await request(app)
			.post("/api/auth/login")
			.send(credentials);

		expect(res.status).toBe(200);
		expect(res.body.status).toBe("success");
		expect(res.body.message).toBe("Inicio de sesión exitoso");
		expect(res.body.data.token).toBeDefined();
		expect(typeof res.body.data.token).toBe("string");
		expect(res.body.data.user).toBeDefined();
		expect(res.body.data.user.email).toBe(credentials.email);
	});

	it("should return 401 with wrong password", async () => {
		const res = await request(app)
			.post("/api/auth/login")
			.send({
				email: credentials.email,
				password: "WrongPass123",
			});

		expect(res.status).toBe(401);
		expect(res.body.status).toBe("fail");
		expect(res.body.message).toBe("Credenciales inválidas");
	});
});
