// src/middlewares/error.middleware.ts
import type { Request, Response, NextFunction } from "express";
import { Prisma } from "@prisma/client";
import { AppError } from "../utils/AppError.js";
import { env } from "../config/env.js";

/**
 * Middleware global de manejo de errores.
 * Debe ir SIEMPRE al final de la pila de middlewares en app.ts
 * con sus 4 parámetros (err, req, res, next).
 */
export const errorHandler = (
	err: Error | AppError,
	_req: Request,
	res: Response,
	_next: NextFunction,
): void => {
	// ── Errores operacionales (AppError) ──────────────────────
	if (err instanceof AppError) {
		res.status(err.statusCode).json({
			status: err.status,
			message: err.message,
		});
		return;
	}

	// ── Errores de Prisma ─────────────────────────────────────
	if (err instanceof Prisma.PrismaClientKnownRequestError) {
		if (err.code === "P2002") {
			// Violación de restricción UNIQUE
			res.status(409).json({
				status: "fail",
				message: "Violación de unicidad: el registro ya existe",
			});
			return;
		}
		if (err.code === "P2025") {
			// Registro no encontrado
			res.status(404).json({
				status: "fail",
				message: "Registro no encontrado",
			});
			return;
		}
	}

	if (err instanceof Prisma.PrismaClientValidationError) {
		res.status(400).json({
			status: "fail",
			message: "Error de validación en la base de datos",
		});
		return;
	}

	// ── Errores inesperados (500) ─────────────────────────────
	if (env.NODE_ENV === "development") {
		console.error("ERROR 💥", err);
	}

	res.status(500).json({
		status: "error",
		message: "Error interno del servidor",
		...(env.NODE_ENV === "development" && { stack: err.stack }),
	});
};
