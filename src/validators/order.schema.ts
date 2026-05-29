import { z } from "zod";

/**
 * Esquema para crear un pedido (múltiples productos)
 */
export const createOrderSchema = z.object({
	items: z
		.array(
			z.object({
				productId: z
					.string({ error: "productId es requerido" })
					.uuid("productId debe ser un UUID válido"),
				quantity: z
					.number({ error: "quantity es requerida" })
					.int("quantity debe ser un número entero")
					.positive("quantity debe ser mayor a 0"),
			}),
		)
		.min(1, "El pedido debe contener al menos un producto")
		.refine(
			(items) => {
				// Validar que no haya productos duplicados en el mismo pedido
				const productIds = items.map((i) => i.productId);
				return new Set(productIds).size === productIds.length;
			},
			{ error: "No se permiten productos duplicados en el mismo pedido" },
		),
});

/**
 * Esquema para actualizar el estado de un pedido
 */
export const updateOrderStatusSchema = z.object({
	status: z.enum(["DISPATCHED", "CANCELLED"], {
		error: "El status es requerido",
	}),
});

// Inferir tipos
export type CreateOrderDTO = z.infer<typeof createOrderSchema>;
export type UpdateOrderStatusDTO = z.infer<typeof updateOrderStatusSchema>;
