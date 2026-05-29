// src/middlewares/auth.middleware.ts
import type { Request, Response, NextFunction } from "express";
import { verifyJWT } from "../utils/jwt.js";
import { AppError } from "../utils/AppError.js";

/**
 * Middleware de autenticación.
 * Verifica el JWT enviado en el header Authorization: Bearer <token>
 * y añade el payload decodificado a req.user.
 */
export const authMiddleware = (
	req: Request,
	_res: Response,
	next: NextFunction,
): void => {
	const authHeader = req.headers.authorization;

	if (!authHeader || !authHeader.startsWith("Bearer ")) {
		return next(new AppError("Token de autenticación no proporcionado", 401));
	}

	const token = authHeader.split(" ")[1];
	
	if (!token) {
		return next(new AppError("Token de autenticación inválido", 401));
	}

	try {
		const decoded = verifyJWT(token);
		const reqWithUser = req as any;
		reqWithUser.user = decoded;
		next();
	} catch (error) {
		return next(new AppError("Token inválido o expirado", 401));
	}
};
