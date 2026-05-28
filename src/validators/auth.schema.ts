// src/validators/auth.schema.ts
import { z } from "zod";

/**
 * Esquema para registro de usuario
 */
export const registerSchema = z.object({
	email: z
		.string({ required_error: "El email es requerido" })
		.email("Email inválido")
		.min(5, "Email muy corto")
		.max(100, "Email muy largo")
		.trim()
		.toLowerCase(),
	password: z
		.string({ required_error: "La contraseña es requerida" })
		.min(8, "La contraseña debe tener al menos 8 caracteres")
		.max(100, "Contraseña muy larga")
		.regex(
			/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/,
			"La contraseña debe contener al menos una mayúscula, una minúscula y un número",
		),
	role: z.enum(["ADMIN", "OPERATOR"]).default("OPERATOR"),
});

/**
 * Esquema para login
 */
export const loginSchema = z.object({
	email: z
		.string({ required_error: "El email es requerido" })
		.email("Email inválido")
		.trim()
		.toLowerCase(),
	password: z
		.string({ required_error: "La contraseña es requerida" })
		.min(1, "La contraseña es requerida"),
});

// Inferir tipos automáticamente desde los esquemas
export type RegisterDTO = z.infer<typeof registerSchema>;
export type LoginDTO = z.infer<typeof loginSchema>;
