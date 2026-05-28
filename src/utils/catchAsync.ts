// src/utils/catchAsync.ts
import type { Request, Response, NextFunction, RequestHandler } from "express";

/**
 * Wrapper para controllers async que propaga errores al errorHandler global.
 * Evita usar try/catch en cada controller.
 */
export const catchAsync = (
	fn: (req: Request, res: Response, next: NextFunction) => Promise<any>,
): RequestHandler => {
	return (req, res, next) => {
		Promise.resolve(fn(req, res, next)).catch(next);
	};
};
