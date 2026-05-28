// src/utils/hash.ts
import bcrypt from "bcryptjs";
import { env } from "../config/env.js";

/**
 * Hashea una contraseña usando bcryptjs
 * @param plainPassword - Contraseña en texto plano
 * @returns Hash bcrypt (60 caracteres con salt incluido)
 */
export const hashPassword = async (plainPassword: string): Promise<string> => {
	return bcrypt.hash(plainPassword, env.BCRYPT_SALT_ROUNDS);
};

/**
 * Compara una contraseña en texto plano con un hash bcrypt
 * @param plainPassword - Contraseña a verificar
 * @param hashedPassword - Hash almacenado en BD
 * @returns true si coinciden, false en caso contrario
 */
export const comparePassword = async (
	plainPassword: string,
	hashedPassword: string,
): Promise<boolean> => {
	return bcrypt.compare(plainPassword, hashedPassword);
};
