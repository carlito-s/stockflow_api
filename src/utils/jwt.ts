// src/utils/jwt.ts
import jwt, { SignOptions } from "jsonwebtoken";
import { env } from "../config/env.js";
import type { Role } from "@prisma/client";

/**
 * Payload que se incluye dentro del JWT
 */
export interface JwtPayload {
	id: string;
	email: string;
	role: Role;
}

/**
 * Firma un JWT con los datos del usuario autenticado
 */
export const signJWT = (payload: JwtPayload): string => {
	const options: SignOptions = {
		expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"],
	};

	return jwt.sign(payload, env.JWT_SECRET, options);
};

/**
 * Verifica y decodifica un JWT
 * @throws Error si el token es inválido o expiró
 */
export const verifyJWT = (token: string): JwtPayload => {
	return jwt.verify(token, env.JWT_SECRET) as JwtPayload;
};
