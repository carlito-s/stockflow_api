import { jest } from "@jest/globals";

// ---------------------------------------------------------------------------
// Mocks — MUST be before imports (hoisted by Jest transform)
// ---------------------------------------------------------------------------

jest.mock("../../../utils/hash.js", () => ({
	hashPassword: jest.fn().mockResolvedValue("hashed_password"),
	comparePassword: jest.fn(),
}));

jest.mock("../../../utils/jwt.js", () => ({
	signJWT: jest.fn().mockReturnValue("test-token"),
}));

jest.mock("../../../config/prisma.js", () => ({
	__esModule: true,
	default: {
		user: { findUnique: jest.fn(), create: jest.fn() },
	},
}));

// ---------------------------------------------------------------------------
// Imports (prisma is now the mocked version)
// ---------------------------------------------------------------------------

import { authService } from "../../../services/auth.service.js";
import prisma from "../../../config/prisma.js";
import { AppError } from "../../../utils/AppError.js";
import { comparePassword } from "../../../utils/hash.js";

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("AuthService", () => {
	beforeEach(() => {
		jest.clearAllMocks();
	});

	const registerData = {
		email: "test@example.com",
		password: "Password123",
		role: "OPERATOR" as const,
	};

	const mockUser = {
		id: "user-id-1",
		email: "test@example.com",
		role: "OPERATOR" as const,
		createdAt: new Date("2025-01-01"),
	};

	// -----------------------------------------------------------------------
	// register()
	// -----------------------------------------------------------------------

	describe("register()", () => {
		it("should create a user successfully", async () => {
			(prisma.user.findUnique as jest.Mock).mockResolvedValue(null);
			(prisma.user.create as jest.Mock).mockResolvedValue(mockUser);

			const result = await authService.register(registerData);

			expect(result).toEqual(mockUser);
			expect(prisma.user.findUnique).toHaveBeenCalledWith({
				where: { email: registerData.email },
			});
			expect(prisma.user.create).toHaveBeenCalledWith({
				data: {
					email: registerData.email,
					password: "hashed_password",
					role: registerData.role,
				},
				select: {
					id: true,
					email: true,
					role: true,
					createdAt: true,
				},
			});
		});

		it("should throw AppError(409) when email already exists", async () => {
			(prisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);

			await expect(authService.register(registerData)).rejects.toMatchObject({
				statusCode: 409,
				message: "El email ya está registrado",
			});
		});
	});

	// -----------------------------------------------------------------------
	// login()
	// -----------------------------------------------------------------------

	describe("login()", () => {
		const loginData = { email: "test@example.com", password: "Password123" };
		const mockUserWithPassword = {
			...mockUser,
			password: "hashed_password",
		};

		it("should return token and user on success", async () => {
			(prisma.user.findUnique as jest.Mock).mockResolvedValue(
				mockUserWithPassword,
			);

			(comparePassword as jest.Mock).mockResolvedValue(true);

			const result = await authService.login(loginData);

			expect(result).toMatchObject({
				token: "test-token",
				user: {
					id: mockUser.id,
					email: mockUser.email,
					role: mockUser.role,
				},
			});
			expect(prisma.user.findUnique).toHaveBeenCalledWith({
				where: { email: loginData.email },
			});
		});

		it("should throw AppError(401) when password is wrong", async () => {
			(prisma.user.findUnique as jest.Mock).mockResolvedValue(
				mockUserWithPassword,
			);

			(comparePassword as jest.Mock).mockResolvedValue(false);

			await expect(authService.login(loginData)).rejects.toMatchObject({
				statusCode: 401,
				message: "Credenciales inválidas",
			});
		});

		it("should throw AppError(401) when user is not found", async () => {
			(prisma.user.findUnique as jest.Mock).mockResolvedValue(null);

			await expect(authService.login(loginData)).rejects.toMatchObject({
				statusCode: 401,
				message: "Credenciales inválidas",
			});
		});
	});
});
