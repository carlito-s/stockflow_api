# StockFlow API - Documento de Base de Datos (DBD)
 
**ORM:** Prisma 7.x  
**Motor:** SQLite 3 (archivo `prisma/dev.db`)  
**Estrategia:** Schema-First con migraciones versionadas  

---

## 📑 Tabla de Contenidos

1. [Visión General del Modelo de Datos](#1-visión-general-del-modelo-de-datos)
2. [Diagrama Entidad-Relación (ER)](#2-diagrama-entidad-relación-er)
3. [Esquema Prisma Completo](#3-esquema-prisma-completo)
4. [Descripción Detallada de Entidades](#4-descripción-detallada-de-entidades)
5. [Relaciones y Cardinalidad](#5-relaciones-y-cardinalidad)
6. [Índices y Restricciones](#6-índices-y-restricciones)
7. [Estrategia de Migraciones](#7-estrategia-de-migraciones)
8. [Datos Semilla (Seed)](#8-datos-semilla-seed)
9. [Consultas Prisma Clave](#9-consultas-prisma-clave)
10. [Consideraciones SQLite vs PostgreSQL](#10-consideraciones-sqlite-vs-postgresql)
11. [Decisiones de Diseño (ADR)](#11-decisiones-de-diseño-adr)
12. [Checklist de Integridad](#12-checklist-de-integridad)

---

## 1. Visión General del Modelo de Datos

El modelo de datos de StockFlow API está diseñado bajo el **paradigma relacional** con 5 entidades principales que representan los conceptos de dominio del sistema de logística:

| Entidad | Dominio | Propósito |
|---------|---------|-----------|
| `User` | Autenticación | Representa operadores y administradores del sistema. |
| `Category` | Catálogo | Agrupa productos por familia (ej: Electrónica, Alimentos). |
| `Product` | Inventario | Unidad de stock con control de cantidades y alertas. |
| `Order` | Transaccional | Cabecera de pedido con estado de ciclo de vida. |
| `OrderItem` | Transaccional | Línea de detalle con precio histórico congelado. |

### Principios de Diseño Aplicados

- ✅ **Normalización 3NF:** Eliminación de redundancias (el precio se congela en `OrderItem`, no se recalcula desde `Product`).
- ✅ **Integridad referencial:** FKs con `onDelete` estratégico según contexto.
- ✅ **Inmutabilidad histórica:** `priceAtOrder` preserva el precio al momento de la compra.
- ✅ **Trazabilidad:** `operatorId` vincula cada pedido con el usuario que lo creó.

---

## 2. Diagrama Entidad-Relación (ER)

```mermaid
---
id: 3e60cf5f-2713-4360-b9eb-47627d6cf6d3
---
erDiagram
    USER ||--o{ ORDER : "crea (1:N)"
    CATEGORY ||--o{ PRODUCT : "agrupa (1:N)"
    ORDER ||--|{ ORDER_ITEM : "contiene (1:N)"
    PRODUCT ||--o{ ORDER_ITEM : "participa en (1:N)"

    USER {
        String id PK "UUID"
        String email UK "Único"
        String password "Hash bcrypt"
        Role role "ADMIN | OPERATOR"
        DateTime createdAt
        DateTime updatedAt
    }

    CATEGORY {
        String id PK "UUID"
        String name UK "Único"
        DateTime createdAt
    }

    PRODUCT {
        String id PK "UUID"
        String name
        String sku UK "Código inventario"
        Int stock "Cantidad actual"
        Int minStock "Umbral alerta"
        Float price
        String categoryId FK
        DateTime createdAt
        DateTime updatedAt
    }

    ORDER {
        String id PK "UUID"
        String operatorId FK
        OrderStatus status "PENDING | DISPATCHED | CANCELLED"
        DateTime createdAt
        DateTime updatedAt
    }

    ORDER_ITEM {
        String id PK "UUID"
        String orderId FK
        String productId FK
        Int quantity
        Float priceAtOrder "Precio histórico"
    }
```

### Diagrama de Flujo de Datos Transaccional

```
         ┌──────────────┐
         │   Category   │
         └──────┬───────┘
                │ 1
                │
                │ N
         ┌──────▼───────┐          ┌──────────────┐
         │   Product    │◄─────────┤     User     │
         │  (stock)     │          │ (operatorId) │
         └──────┬───────┘          └──────┬───────┘
                │ 1                       │ 1
                │                         │
                │ N                       │ N
         ┌──────▼───────┐          ┌──────▼───────┐
         │  OrderItem   ├──────────┤    Order     │
         │ (qty, price) │    N   1 │  (status)    │
         └──────────────┘          └──────────────┘
```

---

## 3. Esquema Prisma 

```prisma
// prisma/schema.prisma

// ============================================================
//  GENERATOR & DATASOURCE
// ============================================================
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"   // URL moved to prisma.config.ts
}

// ============================================================
//  ENUMS (Prisma los simula como String en SQLite)
// ============================================================

/// Roles del sistema (RBAC)
enum Role {
  ADMIN
  OPERATOR
}

/// Estados del ciclo de vida de un pedido
enum OrderStatus {
  PENDING
  DISPATCHED
  CANCELLED
}

// ============================================================
//  MODELOS
// ============================================================

/// Usuario del sistema (ADMIN u OPERATOR)
model User {
  id        String   @id @default(uuid())
  email     String   @unique
  password  String   // Hash bcrypt ($2a$...)
  role      Role     @default(OPERATOR)
  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")

  // Relación 1:N con Order
  orders    Order[]

  @@map("users")
}

/// Categoría de productos
model Category {
  id        String    @id @default(uuid())
  name      String    @unique
  createdAt DateTime  @default(now()) @map("created_at")

  // Relación 1:N con Product
  products  Product[]

  @@map("categories")
}

/// Producto del inventario
model Product {
  id         String   @id @default(uuid())
  name       String
  sku        String   @unique           // Stock Keeping Unit
  stock      Int      @default(0)
  minStock   Int      @default(5) @map("min_stock")
  price      Float
  categoryId String   @map("category_id")
  createdAt  DateTime @default(now()) @map("created_at")
  updatedAt  DateTime @updatedAt @map("updated_at")

  // Relaciones
  category   Category    @relation(fields: [categoryId], references: [id], onDelete: Restrict)
  orderItems OrderItem[]

  @@index([categoryId])
  @@map("products")
}

/// Pedido (cabecera)
model Order {
  id         String      @id @default(uuid())
  operatorId String      @map("operator_id")
  status     OrderStatus @default(PENDING)
  createdAt  DateTime    @default(now()) @map("created_at")
  updatedAt  DateTime    @updatedAt @map("updated_at")

  // Relaciones
  operator   User        @relation(fields: [operatorId], references: [id], onDelete: Restrict)
  items      OrderItem[]

  @@index([operatorId])
  @@index([status])
  @@map("orders")
}

/// Línea de detalle del pedido (tabla pivote explícita M:N)
model OrderItem {
  id           String @id @default(uuid())
  orderId      String @map("order_id")
  productId    String @map("product_id")
  quantity     Int
  priceAtOrder Float  @map("price_at_order")  // Precio histórico congelado

  // Relaciones
  order        Order   @relation(fields: [orderId], references: [id], onDelete: Cascade)
  product      Product @relation(fields: [productId], references: [id], onDelete: Restrict)

  @@unique([orderId, productId])   // Evita productos duplicados en un mismo pedido
  @@index([productId])
  @@map("order_items")
}
```

---

## 4. Descripción Detallada de Entidades

### 4.1 `User` - Usuario del Sistema

| Campo | Tipo | Restricción | Descripción |
|-------|------|-------------|-------------|
| `id` | String (UUID) | PK | Identificador único autogenerado. |
| `email` | String | UNIQUE | Email usado como credencial de login. |
| `password` | String | - | Hash bcrypt (60 caracteres, incluye salt). |
| `role` | Enum | DEFAULT=OPERATOR | Rol para RBAC. |
| `createdAt` | DateTime | DEFAULT=now() | Auditoría de creación. |
| `updatedAt` | DateTime | @updatedAt | Última modificación. |

**Notas de seguridad:**
- ❌ Nunca se retorna el campo `password` en respuestas API.
- ✅ Se usa `select` de Prisma para excluirlo: `{ password: false }`.

### 4.2 `Category` - Categoría

| Campo | Tipo | Restricción | Descripción |
|-------|------|-------------|-------------|
| `id` | String (UUID) | PK | Identificador único. |
| `name` | String | UNIQUE | Nombre de la categoría (ej: "Electrónica"). |
| `createdAt` | DateTime | DEFAULT=now() | Auditoría. |

### 4.3 `Product` - Producto

| Campo | Tipo | Restricción | Descripción |
|-------|------|-------------|-------------|
| `id` | String (UUID) | PK | Identificador único. |
| `name` | String | - | Nombre comercial del producto. |
| `sku` | String | UNIQUE | Código único de inventario (ej: `LAPTOP-HP-15`). |
| `stock` | Int | DEFAULT=0 | Cantidad actual disponible. |
| `minStock` | Int | DEFAULT=5 | Umbral para alerta de bajo stock. |
| `price` | Float | - | Precio de venta actual. |
| `categoryId` | String (FK) | NOT NULL | Categoría a la que pertenece. |

**Regla de negocio:** No se puede eliminar una categoría con productos asociados (`onDelete: Restrict`).

### 4.4 `Order` - Pedido

| Campo | Tipo | Restricción | Descripción |
|-------|------|-------------|-------------|
| `id` | String (UUID) | PK | Identificador único del pedido. |
| `operatorId` | String (FK) | NOT NULL | Usuario que creó el pedido. |
| `status` | Enum | DEFAULT=PENDING | Estado del ciclo de vida. |
| `createdAt` | DateTime | DEFAULT=now() | Fecha de creación. |
| `updatedAt` | DateTime | @updatedAt | Última transición de estado. |

**Máquina de estados válida:**
```
PENDING ──► DISPATCHED
   │
   └──────► CANCELLED
```

### 4.5 `OrderItem` - Detalle del Pedido

| Campo | Tipo | Restricción | Descripción |
|-------|------|-------------|-------------|
| `id` | String (UUID) | PK | Identificador único. |
| `orderId` | String (FK) | NOT NULL | Pedido padre. |
| `productId` | String (FK) | NOT NULL | Producto referenciado. |
| `quantity` | Int | > 0 | Cantidad solicitada. |
| `priceAtOrder` | Float | - | Precio histórico al momento de la compra. |

**Restricción compuesta:** `@@unique([orderId, productId])` evita que un mismo producto aparezca dos veces en el mismo pedido.

---

## 5. Relaciones y Cardinalidad

| Relación | Tipo | onDelete | Justificación |
|----------|------|----------|---------------|
| `Category → Product` | 1:N | **Restrict** | Impide borrar categorías con productos asociados (integridad referencial). |
| `User → Order` | 1:N | **Restrict** | Preserva historial de pedidos aunque se desactive un usuario. |
| `Order → OrderItem` | 1:N | **Cascade** | Al borrar pedido, se eliminan sus líneas de detalle. |
| `Product → OrderItem` | 1:N | **Restrict** | Impide borrar productos referenciados en pedidos históricos. |

### ¿Por qué `Restrict` y no `Set Null`?

La trazabilidad histórica es un requisito crítico en sistemas de logística. Eliminar un producto que ya fue vendido corrompería la auditoría. Por eso preferimos impedir la eliminación (`Restrict`) y forzar el uso de **soft delete** (marcar como inactivo) en futuras iteraciones.

---

## 6. Índices y Restricciones

### 6.1 Índices Declarados

| Entidad | Campo(s) | Tipo | Justificación |
|---------|----------|------|---------------|
| `User` | `email` | UNIQUE | Búsqueda rápida en login. |
| `Product` | `sku` | UNIQUE | Lookup por código de inventario. |
| `Product` | `categoryId` | INDEX | Filtro eficiente `GET /products?category=X`. |
| `Order` | `operatorId` | INDEX | Listar pedidos por operador. |
| `Order` | `status` | INDEX | Filtros por estado (reportes). |
| `OrderItem` | `[orderId, productId]` | UNIQUE | Evita duplicados en mismo pedido. |
| `OrderItem` | `productId` | INDEX | Búsqueda inversa (¿en qué pedidos está este producto?). |

### 6.2 Consultas Críticas Optimizadas

```sql
-- Endpoint GET /api/reports/low-stock (RF-010)
SELECT * FROM products WHERE stock <= min_stock;
-- Usa escaneo secuencial pero es aceptable; para volúmenes altos,
-- considerar índice parcial en PostgreSQL.

-- Endpoint GET /api/products?category=ID (RF-007)
SELECT * FROM products WHERE category_id = ?;
-- Usa el índice sobre categoryId.
```

---

## 7. Estrategia de Migraciones

### 7.1 Flujo de Trabajo

```bash
# 1. Modificar schema.prisma
# 2. Generar migración con nombre descriptivo
npx prisma migrate dev --name init_schema

# 3. Prisma crea:
#    prisma/migrations/20260528143022_init_schema/migration.sql
#    prisma/migrations/migration_lock.toml

# 4. Regenerar cliente cuando cambie el schema
npx prisma generate

# 5. Reset completo (SOLO en desarrollo)
npx prisma migrate reset
```

### 7.2 Convención de Nombres

| Cambio | Nombre sugerido |
|--------|-----------------|
| Schema inicial | `init_schema` |
| Agregar campo | `add_X_to_Y` |
| Eliminar campo | `remove_X_from_Y` |
| Crear índice | `add_index_X_on_Y` |
| Renombrar | `rename_X_to_Y` |

### 7.3 Scripts NPM

```json
{
  "scripts": {
    "dev": "nodemon",
    "build": "tsc",
    "start": "node dist/server.js",
    "typecheck": "tsc --noEmit",
    "test": "jest",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage",
    "db:generate": "prisma generate",
    "db:migrate": "prisma migrate dev",
    "db:reset": "prisma migrate reset",
    "db:seed": "tsx prisma/seed.ts",
    "db:studio": "prisma studio"
  }
}
```

---

## 8. Datos Semilla (Seed)

Archivo: `prisma/seed.ts`

```typescript
import { PrismaClient, Role, OrderStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Iniciando seed de StockFlow API...');

  // ─────────────────────────────────────────────
  // 1. USUARIOS
  // ─────────────────────────────────────────────
  const passwordHash = await bcrypt.hash('Password123!', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@stockflow.com' },
    update: {},
    create: {
      email: 'admin@stockflow.com',
      password: passwordHash,
      role: Role.ADMIN,
    },
  });

  const operator = await prisma.user.upsert({
    where: { email: 'operator@stockflow.com' },
    update: {},
    create: {
      email: 'operator@stockflow.com',
      password: passwordHash,
      role: Role.OPERATOR,
    },
  });

  console.log('✅ Usuarios creados:', { admin: admin.email, operator: operator.email });

  // ─────────────────────────────────────────────
  // 2. CATEGORÍAS
  // ─────────────────────────────────────────────
  const categories = await Promise.all([
    prisma.category.upsert({
      where: { name: 'Electrónica' },
      update: {},
      create: { name: 'Electrónica' },
    }),
    prisma.category.upsert({
      where: { name: 'Oficina' },
      update: {},
      create: { name: 'Oficina' },
    }),
    prisma.category.upsert({
      where: { name: 'Alimentos' },
      update: {},
      create: { name: 'Alimentos' },
    }),
  ]);

  const [electronica, oficina, alimentos] = categories;
  console.log('✅ Categorías creadas:', categories.length);

  // ─────────────────────────────────────────────
  // 3. PRODUCTOS
  // ─────────────────────────────────────────────
  const products = await Promise.all([
    prisma.product.create({
      data: {
        name: 'Laptop HP 15"',
        sku: 'LAPTOP-HP-15',
        stock: 25,
        minStock: 5,
        price: 1200.00,
        categoryId: electronica.id,
      },
    }),
    prisma.product.create({
      data: {
        name: 'Mouse Logitech MX',
        sku: 'MOUSE-LOGI-MX',
        stock: 50,
        minStock: 10,
        price: 89.99,
        categoryId: electronica.id,
      },
    }),
    prisma.product.create({
      data: {
        name: 'Teclado Mecánico',
        sku: 'TECL-MEC-01',
        stock: 3,             // ⚠️ Bajo stock para prueba
        minStock: 5,
        price: 149.50,
        categoryId: oficina.id,
      },
    }),
    prisma.product.create({
      data: {
        name: 'Resma Papel A4',
        sku: 'PAP-A4-500',
        stock: 100,
        minStock: 20,
        price: 8.50,
        categoryId: oficina.id,
      },
    }),
    prisma.product.create({
      data: {
        name: 'Café Premium 1kg',
        sku: 'CAFE-PREM-1K',
        stock: 2,             // ⚠️ Bajo stock para prueba
        minStock: 10,
        price: 24.00,
        categoryId: alimentos.id,
      },
    }),
  ]);

  console.log('✅ Productos creados:', products.length);

  // ─────────────────────────────────────────────
  // 4. PEDIDO DE EJEMPLO
  // ─────────────────────────────────────────────
  const laptop = products[0];
  const mouse = products[1];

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
            quantity: 5,
            priceAtOrder: mouse.price,
          },
        ],
      },
    },
  });

  console.log('✅ Pedido de ejemplo creado:', order.id);
  console.log('🎉 Seed completado exitosamente.');
}

main()
  .catch((e) => {
    console.error('❌ Error en seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
```

### Credenciales de Prueba

| Email | Password | Rol |
|-------|----------|-----|
| `admin@stockflow.com` | `Password123!` | ADMIN |
| `operator@stockflow.com` | `Password123!` | OPERATOR |

### Configuración en `package.json`

```json
{
  "prisma": {
    "seed": "tsx prisma/seed.ts"
  }
}
```

---

## 9. Consultas Prisma Clave

### 9.1 Login (Auth)

```typescript
const user = await prisma.user.findUnique({
  where: { email },
  select: { id: true, email: true, password: true, role: true },
});
```

### 9.2 Productos con Bajo Stock (RF-010)

Prisma no soporta comparación directa entre columnas en `where`. La implementación actual usa filtro en memoria a través del servicio:

```typescript
// src/services/product.service.ts
async getLowStock() {
  const allProducts = await prisma.product.findMany({
    include: { category: true },
  });
  const lowStock = allProducts.filter((p) => p.stock <= p.minStock);
  return { count: lowStock.length, products: lowStock };
}
```

**Alternativa con raw query** (recomendada para volúmenes mayores):
```typescript
const lowStock = await prisma.$queryRaw`
  SELECT p.*, c.name as category_name
  FROM products p
  INNER JOIN categories c ON p.category_id = c.id
  WHERE p.stock <= p.min_stock
`;
```

> ⚠️ El filtro en memoria es aceptable para el volumen actual del proyecto (~50 productos). Para escalar a miles de registros, migrar a la raw query.

### 9.3 ⭐ Creación Transaccional de Pedido (RF-013 → RF-018)

```typescript
import prisma from '../config/prisma';
import { AppError } from '../utils/AppError';

interface CreateOrderInput {
  operatorId: string;
  items: { productId: string; quantity: number }[];
}

export async function createOrder(input: CreateOrderInput) {
  return prisma.$transaction(async (tx) => {
    // 1. Obtener productos con bloqueo implícito
    const productIds = input.items.map(i => i.productId);
    const products = await tx.product.findMany({
      where: { id: { in: productIds } },
    });

    if (products.length !== productIds.length) {
      throw new AppError('Uno o más productos no existen', 404);
    }

    // 2. Validar stock suficiente
    const productMap = new Map(products.map(p => [p.id, p]));
    for (const item of input.items) {
      const product = productMap.get(item.productId)!;
      if (product.stock < item.quantity) {
        throw new AppError(
          `Stock insuficiente para "${product.name}" (SKU: ${product.sku}). ` +
          `Disponible: ${product.stock}, Solicitado: ${item.quantity}`,
          400
        );
      }
    }

    // 3. Descontar stock de cada producto
    for (const item of input.items) {
      await tx.product.update({
        where: { id: item.productId },
        data: { stock: { decrement: item.quantity } },
      });
    }

    // 4. Crear Order + OrderItems anidados
    const order = await tx.order.create({
      data: {
        operatorId: input.operatorId,
        status: 'PENDING',
        items: {
          create: input.items.map(item => {
            const product = productMap.get(item.productId)!;
            return {
              productId: item.productId,
              quantity: item.quantity,
              priceAtOrder: product.price,
            };
          }),
        },
      },
      include: { items: { include: { product: true } } },
    });

    return order;
  });
}
```

### 9.4 ⭐ Cancelación con Reintegro de Stock (RF-021)

```typescript
export async function cancelOrder(orderId: string) {
  return prisma.$transaction(async (tx) => {
    // 1. Obtener pedido con sus items
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order) {
      throw new AppError('Pedido no encontrado', 404);
    }

    if (order.status !== 'PENDING') {
      throw new AppError(
        `No se puede cancelar un pedido en estado ${order.status}`,
        400
      );
    }

    // 2. Reintegrar stock de cada producto
    for (const item of order.items) {
      await tx.product.update({
        where: { id: item.productId },
        data: { stock: { increment: item.quantity } },
      });
    }

    // 3. Actualizar estado
    const updated = await tx.order.update({
      where: { id: orderId },
      data: { status: 'CANCELLED' },
      include: {
        items: { include: { product: true } },
        operator: { select: { email: true } },
      },
    });

    return updated;
  });
}
```

### 9.5 Detalle de Pedido (RF-019)

```typescript
const order = await prisma.order.findUnique({
  where: { id },
  include: {
    operator: { select: { id: true, email: true, role: true } },
    items: {
      include: {
        product: {
          select: { id: true, name: true, sku: true },
        },
      },
    },
  },
});
```

---

## 10. Consideraciones SQLite vs PostgreSQL

| Característica | SQLite (actual) | PostgreSQL (producción) |
|----------------|-----------------|-------------------------|
| **Enums** | Simulados como `String` | Nativos (`CREATE TYPE`) |
| **UUID** | `String` + `uuid()` de Prisma | Tipo nativo `UUID` |
| **Concurrencia** | Limitada (1 writer) | Alta (MVCC) |
| **Transacciones** | ✅ Soportadas (usadas en OrderService) | ✅ + `SELECT FOR UPDATE` |
| **Índices parciales** | ❌ No soportados | ✅ `WHERE stock <= min_stock` |
| **JSON columns** | Limitado | ✅ `JSONB` nativo |
| **Deployment** | Archivo único `dev.db` | Servidor dedicado |

### 🔀 Cómo migrar a PostgreSQL en el futuro

```prisma
// Cambiar solo el datasource
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

Luego:
```bash
# Borrar migraciones SQLite
rm -rf prisma/migrations prisma/dev.db

# Crear migración inicial para PostgreSQL
npx prisma migrate dev --name init_postgres
```

> 💡 **ADR-001 ya justifica** que SQLite es adecuado para el alcance académico del examen.

---

## 11. Decisiones de Diseño (ADR)

### ADR-DB-001: Uso de UUID en lugar de Int autoincremental

| Aspecto | Decisión |
|---------|----------|
| **Contexto** | Prisma soporta ambos enfoques. |
| **Decisión** | Usar **UUID** (`@default(uuid())`) como PK en todas las entidades. |
| **Justificación** | 1) No revela volumen de negocio (seguridad por oscuridad). 2) Facilita futuras migraciones a microservicios (IDs globales). 3) Permite generar IDs en el cliente si fuera necesario. |
| **Trade-offs** | IDs más largos (36 chars) → mayor almacenamiento e índices más grandes. Aceptable para el volumen del proyecto. |

### ADR-DB-002: `OrderItem` como entidad explícita (no M:N implícita)

| Aspecto | Decisión |
|---------|----------|
| **Contexto** | Prisma permite M:N implícita (`Product[]` en `Order`). |
| **Decisión** | Usar entidad **`OrderItem`** explícita con campos adicionales. |
| **Justificación** | Necesitamos almacenar `quantity` y `priceAtOrder` por línea, imposibles en M:N implícita. Además, el precio histórico es crítico para auditoría. |

### ADR-DB-003: `priceAtOrder` como campo congelado

| Aspecto | Decisión |
|---------|----------|
| **Contexto** | El precio de un producto puede cambiar en el tiempo. |
| **Decisión** | Al crear `OrderItem`, copiar `product.price` a `priceAtOrder`. |
| **Justificación** | Preserva la integridad histórica del pedido. Si el precio del producto cambia después, el pedido mantiene el precio original acordado. |

### ADR-DB-004: `onDelete: Restrict` en relaciones críticas

| Aspecto | Decisión |
|---------|----------|
| **Contexto** | ¿Qué hacer al borrar un producto con pedidos? |
| **Decisión** | Usar **`Restrict`** en `Product → OrderItem`, `Category → Product`, `User → Order`. |
| **Justificación** | Previene pérdida accidental de datos históricos. Solo `Order → OrderItem` usa `Cascade` porque los items no tienen sentido sin su pedido padre. |

---

## 12. Checklist de Integridad

### Esquema
- [ ] Todos los modelos tienen `id` UUID como PK.
- [ ] Todos los timestamps (`createdAt`, `updatedAt`) están mapeados a `snake_case`.
- [ ] Los campos únicos (`email`, `sku`, `name` de Category) tienen `@unique`.
- [ ] Las relaciones tienen `onDelete` explícitamente declarado.
- [ ] `OrderItem` tiene constraint `@@unique([orderId, productId])`.

### Migraciones
- [ ] Migración inicial aplicada (`prisma migrate dev`).
- [ ] Archivo `dev.db` creado y versionado en `.gitignore`.
- [ ] Cliente Prisma generado (`prisma generate`).

### Seed
- [ ] Seed ejecutable con `npm run db:seed`.
- [ ] Usuarios ADMIN y OPERATOR creados con password hasheada.
- [ ] Al menos 3 categorías, 5 productos y 1 pedido de ejemplo.
- [ ] Uso de `upsert` para idempotencia (seed re-ejecutable).

### Consultas
- [ ] Transacción de creación de pedido usa `$transaction`.
- [ ] Transacción de cancelación reintegra stock.
- [ ] Endpoint de bajo stock filtra correctamente.
- [ ] Login excluye `password` del response.

---

**📌 Próximo paso:** Redactar el documento de **Referencia de API** (`API_REFERENCE.md`) con la especificación completa de cada endpoint: método, path, headers, body, responses y ejemplos curl.