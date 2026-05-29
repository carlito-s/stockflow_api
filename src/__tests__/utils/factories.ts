import type { Prisma } from "@prisma/client";

/**
 * Build a User object with sensible defaults for use in tests.
 * All fields can be overridden via the `overrides` parameter.
 */
export function buildUser(
	overrides: Partial<Prisma.UserUncheckedCreateInput> = {},
): Prisma.UserUncheckedCreateInput {
	return {
		id: crypto.randomUUID(),
		email: `test-${Date.now()}@example.com`,
		password: "hashed_password_placeholder",
		role: "OPERATOR",
		createdAt: new Date(),
		updatedAt: new Date(),
		...overrides,
	};
}

/**
 * Build a Category object with sensible defaults for use in tests.
 * All fields can be overridden via the `overrides` parameter.
 */
export function buildCategory(
	overrides: Partial<Prisma.CategoryUncheckedCreateInput> = {},
): Prisma.CategoryUncheckedCreateInput {
	return {
		id: crypto.randomUUID(),
		name: `Category-${Date.now()}`,
		createdAt: new Date(),
		...overrides,
	};
}

/**
 * Build a Product object with sensible defaults for use in tests.
 * All fields can be overridden via the `overrides` parameter.
 */
export function buildProduct(
	overrides: Partial<Prisma.ProductUncheckedCreateInput> = {},
): Prisma.ProductUncheckedCreateInput {
	return {
		id: crypto.randomUUID(),
		name: "Test Product",
		sku: `SKU-${Date.now()}`,
		stock: 100,
		minStock: 5,
		price: 29.99,
		categoryId: crypto.randomUUID(),
		createdAt: new Date(),
		updatedAt: new Date(),
		...overrides,
	};
}

/**
 * Build an Order object with sensible defaults for use in tests.
 * All fields can be overridden via the `overrides` parameter.
 */
export function buildOrder(
	overrides: Partial<Prisma.OrderUncheckedCreateInput> = {},
): Prisma.OrderUncheckedCreateInput {
	return {
		id: crypto.randomUUID(),
		operatorId: crypto.randomUUID(),
		status: "PENDING",
		createdAt: new Date(),
		updatedAt: new Date(),
		...overrides,
	};
}

/**
 * Build an OrderItem object with sensible defaults for use in tests.
 * All fields can be overridden via the `overrides` parameter.
 */
export function buildOrderItem(
	overrides: Partial<Prisma.OrderItemUncheckedCreateInput> = {},
): Prisma.OrderItemUncheckedCreateInput {
	return {
		id: crypto.randomUUID(),
		orderId: crypto.randomUUID(),
		productId: crypto.randomUUID(),
		quantity: 1,
		priceAtOrder: 29.99,
		...overrides,
	};
}
