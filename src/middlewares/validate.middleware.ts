// src/middlewares/validate.middleware.ts
import type { Request, Response, NextFunction } from "express";
import type { ZodSchema } from "zod";
import { AppError } from "../utils/AppError.js";

/**
 * Middleware reutilizable que valida req.body contra un esquema Zod.
 * Si la validación falla, lanza un AppError 400 con detalles.
 * Si pasa, reemplaza req.body con los datos saneados.
 */
export const validate = (schema: ZodSchema) => {
	return (req: Request, _res: Response, next: NextFunction): void => {
		const result = schema.safeParse(req.body);

		if (!result.success) {
			const errorMessages = result.error.errors
				.map((e) => `${e.path.join(".")}: ${e.message}`)
				.join(" | ");

			return next(
				new AppError(`Datos de entrada inválidos → ${errorMessages}`, 400),
			);
		}

		// Reemplazar body con datos validados y transformados (trim, lowercase, etc.)
		req.body = result.data;
		next();
	};
};
