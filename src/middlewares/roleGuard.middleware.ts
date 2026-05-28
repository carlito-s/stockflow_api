// src/middlewares/roleGuard.middleware.ts
import type { Request, Response, NextFunction } from "express";
import type { Role } from "@prisma/client";
import { AppError } from "../utils/AppError.js";

/**
 * Middleware de autorización RBAC (Role-Based Access Control).
 * Recibe un array de roles permitidos y bloquea con 403 si el usuario
 * autenticado no tiene ninguno de esos roles.
 *
 * Uso: roleGuard(['ADMIN']) o roleGuard(['ADMIN', 'OPERATOR'])
 */
export const roleGuard = (allowedRoles: Role[]) => {
	return (req: Request, _res: Response, next: NextFunction): void => {
		if (!req.user) {
			return next(new AppError("Usuario no autenticado", 401));
		}

		if (!allowedRoles.includes(req.user.role)) {
			return next(
				new AppError(
					`Acceso denegado: se requiere rol ${allowedRoles.join(" o ")}`,
					403,
				),
			);
		}

		next();
	};
};
