import type { Request, Response, NextFunction } from "express";
import type { ZodSchema } from "zod";
import { AppError } from "../utils/AppError.js";

type ValidateSource = "body" | "query" | "params";

/**
 * Middleware reutilizable para validar cualquier parte del request.
 * Por defecto valida req.body.
 */
export const validate = (
	schema: ZodSchema,
	source: ValidateSource = "body",
) => {
	return (req: Request, _res: Response, next: NextFunction): void => {
		const data = req[source];
		const result = schema.safeParse(data);

		if (!result.success) {
			const errorMessages = result.error.issues
				.map((e) => `${e.path.join(".")}: ${e.message}`)
				.join(" | ");

			return next(
				new AppError(`Datos inválidos en ${source} → ${errorMessages}`, 400),
			);
		}

		// Reemplazar con datos validados y transformados
		// Express 5 define query/params como getter-only -> Object.defineProperty funciona siempre
		Object.defineProperty(req, source, {
			value: result.data,
			writable: true,
			configurable: true,
		});
		next();
	};
};
