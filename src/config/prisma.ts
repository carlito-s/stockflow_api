import { PrismaClient } from "@prisma/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import { env } from "./env.js";
import path from "path";

const adapter = new PrismaLibSql({
	url: `file:${path.resolve(process.cwd(), "prisma", "dev.db")}`,
});

const globalForPrisma = globalThis as unknown as {
	prisma: PrismaClient | undefined;
};

export const prisma =
	globalForPrisma.prisma ??
	new PrismaClient({
		adapter,
		log:
			env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
	});

if (env.NODE_ENV !== "production") {
	globalForPrisma.prisma = prisma;
}

export default prisma;
