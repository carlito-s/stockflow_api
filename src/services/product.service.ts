import prisma from "../config/prisma.js";
import { AppError } from "../utils/AppError.js";
import type {
	CreateProductDTO,
	UpdateProductDTO,
	ProductQueryDTO,
} from "../validators/product.schema.js";

class ProductService {
	/**
	 * Crea un nuevo producto en el catálogo.
	 * Valida que la categoría exista y que el SKU sea único.
	 */
	async create(data: CreateProductDTO) {
		// Verificar que la categoría existe
		const category = await prisma.category.findUnique({
			where: { id: data.categoryId },
		});

		if (!category) {
			throw new AppError("La categoría especificada no existe", 404);
		}

		// Verificar que el SKU no exista (Prisma también lo valida con P2002)
		const existingSku = await prisma.product.findUnique({
			where: { sku: data.sku },
		});

		if (existingSku) {
			throw new AppError(`El SKU "${data.sku}" ya está registrado`, 409);
		}

		const product = await prisma.product.create({
			data,
			include: {
				category: { select: { id: true, name: true } },
			},
		});

		return product;
	}

	/**
	 * Lista productos con filtros opcionales.
	 * Soporta filtrado por categoría y búsqueda por nombre/SKU.
	 */
	async findAll(query: ProductQueryDTO) {
		const where: any = {};

		if (query.categoryId) {
			where.categoryId = query.categoryId;
		}

		if (query.search) {
			where.OR = [
				{ name: { contains: query.search } },
				{ sku: { contains: query.search } },
			];
		}

		const products = await prisma.product.findMany({
			where,
			include: {
				category: { select: { id: true, name: true } },
			},
			orderBy: { createdAt: "desc" },
		});

		return products;
	}

	/**
	 * Obtiene un producto por ID.
	 */
	async findById(id: string) {
		const product = await prisma.product.findUnique({
			where: { id },
			include: {
				category: { select: { id: true, name: true } },
			},
		});

		if (!product) {
			throw new AppError("Producto no encontrado", 404);
		}

		return product;
	}

	/**
	 * Actualiza un producto existente.
	 * Valida categoría y SKU único si se modifican.
	 */
	async update(id: string, data: UpdateProductDTO) {
		// Verificar que el producto existe
		const existing = await prisma.product.findUnique({ where: { id } });
		if (!existing) {
			throw new AppError("Producto no encontrado", 404);
		}

		// Si cambia la categoría, validar que exista
		if (data.categoryId) {
			const category = await prisma.category.findUnique({
				where: { id: data.categoryId },
			});
			if (!category) {
				throw new AppError("La categoría especificada no existe", 404);
			}
		}

		// Si cambia el SKU, validar que sea único
		if (data.sku && data.sku !== existing.sku) {
			const skuExists = await prisma.product.findUnique({
				where: { sku: data.sku },
			});
			if (skuExists) {
				throw new AppError(`El SKU "${data.sku}" ya está en uso`, 409);
			}
		}

		const product = await prisma.product.update({
			where: { id },
			data,
			include: {
				category: { select: { id: true, name: true } },
			},
		});

		return product;
	}

	/**
	 * Elimina un producto.
	 * Falla si el producto tiene OrderItems asociados (onDelete: Restrict).
	 */
	async delete(id: string) {
		const existing = await prisma.product.findUnique({
			where: { id },
			include: { _count: { select: { orderItems: true } } },
		});

		if (!existing) {
			throw new AppError("Producto no encontrado", 404);
		}

		if (existing._count.orderItems > 0) {
			throw new AppError(
				"No se puede eliminar el producto: tiene pedidos asociados. " +
					"Considere desactivarlo o modificar su stock.",
				409,
			);
		}

		await prisma.product.delete({ where: { id } });
	}

	/**
	 * Reporte de productos con bajo stock (stock <= minStock).
	 * RF-010: Alerta crítica para reabastecimiento.
	 */
	async getLowStock() {
		// Prisma no soporta comparación entre columnas directamente,
		// por lo que cargamos y filtramos en memoria (aceptable para volúmenes pequeños).
		const allProducts = await prisma.product.findMany({
			include: {
				category: { select: { id: true, name: true } },
			},
			orderBy: { stock: "asc" },
		});

		const lowStock = allProducts.filter((p) => p.stock <= p.minStock);

		return {
			count: lowStock.length,
			products: lowStock,
		};
	}
}

export const productService = new ProductService();
