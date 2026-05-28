// src/controllers/auth.controller.ts
import type { Request, Response } from "express";
import { authService } from "../services/auth.service.js";
import { catchAsync } from "../utils/catchAsync.js";

/**
 * POST /api/auth/register
 * Registra un nuevo usuario en el sistema.
 */
export const register = catchAsync(async (req: Request, res: Response) => {
	const user = await authService.register(req.body);

	res.status(201).json({
		status: "success",
		message: "Usuario registrado exitosamente",
		data: { user },
	});
});

/**
 * POST /api/auth/login
 * Autentica un usuario y retorna un JWT.
 */
export const login = catchAsync(async (req: Request, res: Response) => {
	const result = await authService.login(req.body);

	res.status(200).json({
		status: "success",
		message: "Inicio de sesión exitoso",
		data: result,
	});
});
