// src/types/express.d.ts
import type { JwtPayload } from "../utils/jwt.js";

declare global {
	namespace Express {
		interface Request {
			user?: JwtPayload;
		}
	}
}

// Export vacío para que TypeScript lo trate como módulo
export {};
