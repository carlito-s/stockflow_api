// src/services/auth.service.ts
import prisma from "../config/prisma.js";
import { AppError } from "../utils/AppError.js";
import { hashPassword, comparePassword } from "../utils/hash.js";
import { signJWT, type JwtPayload } from "../utils/jwt.js";
import type { RegisterDTO, LoginDTO } from "../validators/auth.schema.js";

class AuthService {
	/**
	 * Registra un nuevo usuario en el sistema.
	 * - Valida que el email no esté registrado.
	 * - Hashea la contraseña con bcrypt.
	 * - Retorna el usuario creado (sin password).
	 */
	async register(data: RegisterDTO) {
		// Verificar si el email ya existe
		const existingUser = await prisma.user.findUnique({
			where: { email: data.email },
		});

		if (existingUser) {
			throw new AppError("El email ya está registrado", 409);
		}

		// Hashear contraseña
		const hashedPassword = await hashPassword(data.password);

		// Crear usuario
		const user = await prisma.user.create({
			data: {
				email: data.email,
				password: hashedPassword,
				role: data.role,
			},
			select: {
				id: true,
				email: true,
				role: true,
				createdAt: true,
			},
		});

		return user;
	}

	/**
	 * Autentica un usuario y genera un JWT.
	 * - Busca el usuario por email.
	 * - Compara la contraseña con el hash almacenado.
	 * - Firma un JWT con el payload del usuario.
	 */
	async login(data: LoginDTO) {
		// Buscar usuario (incluyendo password para comparar)
		const user = await prisma.user.findUnique({
			where: { email: data.email },
		});

		if (!user) {
			throw new AppError("Credenciales inválidas", 401);
		}

		// Verificar contraseña
		const isPasswordValid = await comparePassword(data.password, user.password);

		if (!isPasswordValid) {
			throw new AppError("Credenciales inválidas", 401);
		}

		// Generar JWT
		const payload: JwtPayload = {
			id: user.id,
			email: user.email,
			role: user.role,
		};

		const token = signJWT(payload);

		return {
			token,
			user: {
				id: user.id,
				email: user.email,
				role: user.role,
			},
		};
	}
}

// Exportar instancia única (patrón Singleton)
export const authService = new AuthService();
