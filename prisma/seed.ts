import { PrismaClient, Role, OrderStatus } from "@prisma/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import bcrypt from "bcryptjs";
import path from "path";

const adapter = new PrismaLibSql({
	url: `file:${path.resolve(process.cwd(), "prisma", "dev.db")}`,
});

const prisma = new PrismaClient({ adapter });

async function main() {
	console.log("🌱 Iniciando seed de StockFlow API...\n");

	// ─────────────────────────────────────────────
	// 1. LIMPIEZA (opcional - útil para re-ejecutar)
	// ─────────────────────────────────────────────
	console.log("🧹 Limpiando datos existentes...");
	await prisma.orderItem.deleteMany();
	await prisma.order.deleteMany();
	await prisma.product.deleteMany();
	await prisma.category.deleteMany();
	await prisma.user.deleteMany();
	console.log("✅ Base de datos limpia.\n");

	// ─────────────────────────────────────────────
	// 2. USUARIOS
	// ─────────────────────────────────────────────
	console.log("👥 Creando usuarios...");
	const passwordHash = await bcrypt.hash("Password123!", 10);

	const admin = await prisma.user.create({
		data: {
			email: "admin@stockflow.com",
			password: passwordHash,
			role: Role.ADMIN,
		},
	});

	const operator = await prisma.user.create({
		data: {
			email: "operator@stockflow.com",
			password: passwordHash,
			role: Role.OPERATOR,
		},
	});

	console.log(`   ✅ ADMIN:    ${admin.email}`);
	console.log(`   ✅ OPERATOR: ${operator.email}\n`);

	// ─────────────────────────────────────────────
	// 3. CATEGORÍAS
	// ─────────────────────────────────────────────
	console.log("📂 Creando categorías...");

	const electronica = await prisma.category.create({
		data: { name: "Electrónica" },
	});

	const oficina = await prisma.category.create({
		data: { name: "Oficina" },
	});

	const alimentos = await prisma.category.create({
		data: { name: "Alimentos" },
	});

	console.log(`   ✅ ${electronica.name}`);
	console.log(`   ✅ ${oficina.name}`);
	console.log(`   ✅ ${alimentos.name}\n`);

	// ─────────────────────────────────────────────
	// 4. PRODUCTOS
	// ─────────────────────────────────────────────
	console.log("📦 Creando productos...");

	const laptop = await prisma.product.create({
		data: {
			name: 'Laptop HP 15"',
			sku: "LAPTOP-HP-15",
			stock: 25,
			minStock: 5,
			price: 1200.0,
			categoryId: electronica.id,
		},
	});

	const mouse = await prisma.product.create({
		data: {
			name: "Mouse Logitech MX Master",
			sku: "MOUSE-LOGI-MX",
			stock: 50,
			minStock: 10,
			price: 89.99,
			categoryId: electronica.id,
		},
	});

	const teclado = await prisma.product.create({
		data: {
			name: "Teclado Mecánico RGB",
			sku: "TECL-MEC-RGB",
			stock: 3, // ⚠️ Bajo stock (3 < 5)
			minStock: 5,
			price: 149.5,
			categoryId: oficina.id,
		},
	});

	const papel = await prisma.product.create({
		data: {
			name: "Resma Papel A4 500 hojas",
			sku: "PAP-A4-500",
			stock: 100,
			minStock: 20,
			price: 8.5,
			categoryId: oficina.id,
		},
	});

	const cafe = await prisma.product.create({
		data: {
			name: "Café Premium Colombiano 1kg",
			sku: "CAFE-COL-1K",
			stock: 2, // ⚠️ Bajo stock (2 < 10)
			minStock: 10,
			price: 24.0,
			categoryId: alimentos.id,
		},
	});

	console.log(`   ✅ ${laptop.name} (Stock: ${laptop.stock})`);
	console.log(`   ✅ ${mouse.name} (Stock: ${mouse.stock})`);
	console.log(`   ⚠️  ${teclado.name} (Stock: ${teclado.stock} - BAJO STOCK)`);
	console.log(`   ✅ ${papel.name} (Stock: ${papel.stock})`);
	console.log(`   ⚠️  ${cafe.name} (Stock: ${cafe.stock} - BAJO STOCK)\n`);

	// ─────────────────────────────────────────────
	// 5. PEDIDO DE EJEMPLO
	// ─────────────────────────────────────────────
	console.log("🛒 Creando pedido de ejemplo...");

	const order = await prisma.order.create({
		data: {
			operatorId: operator.id,
			status: OrderStatus.PENDING,
			items: {
				create: [
					{
						productId: laptop.id,
						quantity: 2,
						priceAtOrder: laptop.price,
					},
					{
						productId: mouse.id,
						quantity: 3,
						priceAtOrder: mouse.price,
					},
				],
			},
		},
		include: {
			items: {
				include: { product: true },
			},
		},
	});

	console.log(`   ✅ Pedido creado: ${order.id}`);
	console.log(`   📋 Estado: ${order.status}`);
	console.log(`   👤 Operador: ${operator.email}`);
	console.log(`   📦 Items: ${order.items.length}`);
	order.items.forEach((item, i) => {
		console.log(
			`      ${i + 1}. ${item.product.name} x${item.quantity} @ $${item.priceAtOrder}`,
		);
	});

	// ─────────────────────────────────────────────
	// RESUMEN FINAL
	// ─────────────────────────────────────────────
	console.log("\n" + "═".repeat(50));
	console.log("🎉 Seed completado exitosamente!");
	console.log("═".repeat(50));
	console.log("\n🔑 Credenciales de prueba:");
	console.log("┌─────────────────────────────────────────────────┐");
	console.log("│ ADMIN:    admin@stockflow.com / Password123!    │");
	console.log("│ OPERATOR: operator@stockflow.com / Password123! │");
	console.log("└─────────────────────────────────────────────────┘");
	console.log("\n📊 Resumen de datos:");
	console.log(`   • 2 usuarios (1 ADMIN, 1 OPERATOR)`);
	console.log(`   • 3 categorías`);
	console.log(`   • 5 productos (2 con bajo stock)`);
	console.log(`   • 1 pedido en estado PENDING`);
	console.log("\n💡 Próximos pasos:");
	console.log("   npm run dev          → Iniciar servidor");
	console.log("   npm run db:studio    → Explorar datos en UI web");
}

main()
	.catch((e) => {
		console.error("\n❌ Error durante el seed:");
		console.error(e);
		process.exit(1);
	})
	.finally(async () => {
		await prisma.$disconnect();
	});
