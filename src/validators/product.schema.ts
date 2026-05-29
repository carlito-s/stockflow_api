import { z } from "zod";

/**
 * Esquema para crear un producto
 */
export const createProductSchema = z.object({
	name: z
		.string({ error: "El nombre es requerido" })
		.min(2, "El nombre debe tener al menos 2 caracteres")
		.max(100, "Nombre muy largo")
		.trim(),
	sku: z
		.string({ error: "El SKU es requerido" })
		.min(3, "SKU muy corto")
		.max(50, "SKU muy largo")
		.regex(
			/^[A-Z0-9-]+$/,
			"SKU debe contener solo mayúsculas, números y guiones",
		),
	stock: z
		.number({ error: "El stock es requerido" })
		.int("Stock debe ser entero")
		.min(0, "Stock no puede ser negativo"),
	minStock: z
		.number({ error: "El stock mínimo es requerido" })
		.int("minStock debe ser entero")
		.min(0, "minStock no puede ser negativo"),
	price: z
		.number({ error: "El precio es requerido" })
		.positive("Precio debe ser mayor a 0"),
	categoryId: z
		.string({ error: "La categoría es requerida" })
		.uuid("categoryId debe ser un UUID válido"),
});

/**
 * Esquema para actualizar un producto (todos los campos opcionales)
 */
export const updateProductSchema = z
	.object({
		name: z.string().min(2).max(100).trim().optional(),
		sku: z
			.string()
			.min(3)
			.max(50)
			.regex(/^[A-Z0-9-]+$/)
			.optional(),
		stock: z.number().int().min(0).optional(),
		minStock: z.number().int().min(0).optional(),
		price: z.number().positive().optional(),
		categoryId: z.string().uuid().optional(),
	})
	.refine((data) => Object.keys(data).length > 0, {
		error: "Debe proporcionar al menos un campo para actualizar",
	});

/**
 * Esquema para query params de filtrado
 */
export const productQuerySchema = z.object({
	categoryId: z.string().uuid().optional(),
	search: z.string().min(1).optional(),
});

// Inferir tipos
export type CreateProductDTO = z.infer<typeof createProductSchema>;
export type UpdateProductDTO = z.infer<typeof updateProductSchema>;
export type ProductQueryDTO = z.infer<typeof productQuerySchema>;
