import { jest } from "@jest/globals";

// ---------------------------------------------------------------------------
// Mocks — MUST be before imports (hoisted by Jest transform)
// ---------------------------------------------------------------------------

jest.mock("../../../config/prisma.js", () => ({
	__esModule: true,
	default: {
		category: { findUnique: jest.fn() },
		product: {
			findUnique: jest.fn(),
			create: jest.fn(),
		},
	},
}));

// ---------------------------------------------------------------------------
// Imports (prisma is now the mocked version)
// ---------------------------------------------------------------------------

import { productService } from "../../../services/product.service.js";
import prisma from "../../../config/prisma.js";
import { AppError } from "../../../utils/AppError.js";

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("ProductService", () => {
	beforeEach(() => {
		jest.clearAllMocks();
	});

	const mockCategory = { id: "cat-1", name: "Electronics" };

	const createData = {
		name: "Laptop",
		sku: "LAP-001",
		stock: 10,
		minStock: 3,
		price: 999.99,
		categoryId: "cat-1",
	};

	const mockProduct = {
		id: "prod-1",
		...createData,
		createdAt: new Date("2025-01-01"),
		updatedAt: new Date("2025-01-01"),
		category: { id: "cat-1", name: "Electronics" },
	};

	// -----------------------------------------------------------------------
	// create()
	// -----------------------------------------------------------------------

	describe("create()", () => {
		it("should create a product successfully", async () => {
			(prisma.category.findUnique as jest.Mock).mockResolvedValue(mockCategory);
			(prisma.product.findUnique as jest.Mock).mockResolvedValue(null);
			(prisma.product.create as jest.Mock).mockResolvedValue(mockProduct);

			const result = await productService.create(createData);

			expect(result).toEqual(mockProduct);
			expect(prisma.category.findUnique).toHaveBeenCalledWith({
				where: { id: createData.categoryId },
			});
			expect(prisma.product.findUnique).toHaveBeenCalledWith({
				where: { sku: createData.sku },
			});
			expect(prisma.product.create).toHaveBeenCalledWith({
				data: createData,
				include: {
					category: { select: { id: true, name: true } },
				},
			});
		});

		it("should throw AppError(404) when category does not exist", async () => {
			(prisma.category.findUnique as jest.Mock).mockResolvedValue(null);

			await expect(productService.create(createData)).rejects.toMatchObject({
				statusCode: 404,
				message: "La categoría especificada no existe",
			});
		});

		it("should throw AppError(409) when SKU already exists", async () => {
			(prisma.category.findUnique as jest.Mock).mockResolvedValue(mockCategory);
			(prisma.product.findUnique as jest.Mock).mockResolvedValue(mockProduct);

			await expect(productService.create(createData)).rejects.toMatchObject({
				statusCode: 409,
				message: `El SKU "${createData.sku}" ya está registrado`,
			});
		});
	});

	// -----------------------------------------------------------------------
	// findById()
	// -----------------------------------------------------------------------

	describe("findById()", () => {
		it("should return a product when found", async () => {
			(prisma.product.findUnique as jest.Mock).mockResolvedValue(mockProduct);

			const result = await productService.findById("prod-1");

			expect(result).toEqual(mockProduct);
			expect(prisma.product.findUnique).toHaveBeenCalledWith({
				where: { id: "prod-1" },
				include: {
					category: { select: { id: true, name: true } },
				},
			});
		});

		it("should throw AppError(404) when product is not found", async () => {
			(prisma.product.findUnique as jest.Mock).mockResolvedValue(null);

			await expect(
				productService.findById("nonexistent-id"),
			).rejects.toMatchObject({
				statusCode: 404,
				message: "Producto no encontrado",
			});
		});
	});
});
