import type { Express } from "express";
import app from "../../app.js";
import prisma from "../../config/prisma.js";
import { PrismaClient } from "@prisma/client";

export interface BootstrapResult {
	app: Express;
	prisma: PrismaClient;
}

export async function bootstrapTest(): Promise<BootstrapResult> {
	// Truncate all tables in reverse dependency order
	await prisma.orderItem.deleteMany();
	await prisma.order.deleteMany();
	await prisma.product.deleteMany();
	await prisma.category.deleteMany();
	await prisma.user.deleteMany();

	return { app, prisma };
}
