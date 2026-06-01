# StockFlow API - Documento de Arquitectura del Software (SAD)

---

## 📑 Tabla de Contenidos

1. [Visión General de la Arquitectura](#1-visión-general-de-la-arquitectura)
2. [Diagrama de Capas](#2-diagrama-de-capas)
3. [Estructura de Directorios](#3-estructura-de-directorios)
4. [Descripción de Capas](#4-descripción-de-capas)
5. [Flujo de Autenticación JWT](#5-flujo-de-autenticación-jwt)
6. [Flujo Transaccional de Pedidos](#6-flujo-transaccional-de-pedidos)
7. [Middlewares](#7-middlewares)
8. [Manejo de Errores](#8-manejo-de-errores)
9. [Decisiones de Arquitectura (ADR)](#9-decisiones-de-arquitectura-adr)
10. [Convenciones de Código](#10-convenciones-de-código)

---

## 1. Visión General de la Arquitectura

StockFlow API implementa una **Arquitectura en Capas (Layered Architecture)** con separación estricta de responsabilidades, siguiendo los principios **SOLID** y el patrón **Service Layer**. Esta elección permite:

- ✅ **Bajo acoplamiento** entre capas.
- ✅ **Alta cohesión** dentro de cada módulo.
- ✅ **Testeabilidad** unitaria de la lógica de negocio.
- ✅ **Mantenibilidad** a largo plazo.
- ✅ **Escalabilidad** futura hacia microservicios si fuera necesario.

### Principios Aplicados

| Principio | Aplicación |
|-----------|------------|
| **SRP** | Cada service/clase tiene una única responsabilidad. |
| **OCP** | Nuevos roles o endpoints se agregan sin modificar middlewares existentes. |
| **LSP** | `AppError` es sustituible por `Error` nativo. |
| **ISP** | Interfaces TypeScript específicas por módulo. |
| **DIP** | Los controllers dependen de abstracciones (servicios), no de Prisma directamente. |

---

## 2. Diagrama de Capas

```
┌─────────────────────────────────────────────────────────────┐
│                      CLIENT (HTTP)                          │
│           Postman / Bruno / Frontend / cURL                 │
└─────────────────────────┬───────────────────────────────────┘
                          │ JSON over HTTP
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                    EXPRESS MIDDLEWARES                      │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────────────┐ │
│  │  cors /      │ │  auth        │ │  validateRequest     │ │
│  │  json /      │ │  Middleware  │ │  (Zod schemas)       │ │
│  │  morgan      │ │              │ │                      │ │
│  └──────────────┘ └──────────────┘ └──────────────────────┘ │
│  ┌──────────────┐ ┌──────────────┐                          │
│  │  roleGuard   │ │  notFound    │                          │
│  └──────────────┘ └──────────────┘                          │
└─────────────────────────┬───────────────────────────────────┘
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                     ROUTES LAYER                            │
│        Definición de endpoints HTTP y binding con           │
│        controladores. Sin lógica de negocio.                │
└─────────────────────────┬───────────────────────────────────┘
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                   CONTROLLERS LAYER                         │
│   - Parseo de request                                       │
│   - Delegación a services                                   │
│   - Formato de response HTTP                                │
└─────────────────────────┬───────────────────────────────────┘
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                    SERVICES LAYER                           │
│   LÓGICA DE NEGOCIO (Transacciones, reglas, cálculos)       │
│   AuthService · ProductService · OrderService               │
└─────────────────────────┬───────────────────────────────────┘
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                  DATA ACCESS LAYER (Prisma)                 │
│         Cliente Prisma + schema.prisma + migraciones        │
└─────────────────────────┬───────────────────────────────────┘
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                      SQLite DATABASE                        │
│                    (prisma/dev.db)                          │
└─────────────────────────────────────────────────────────────┘
```

---

## 3. Estructura de Directorios

```
stockflow-api/
├── prisma/
│   ├── schema.prisma          # Definición del modelo relacional
│   ├── prisma.config.ts       # Configuración del datasource (Prisma 7)
│   ├── migrations/            # Historial de migraciones
│   ├── seed.ts                # Datos iniciales de prueba
│   └── dev.db                 # Archivo SQLite (generado)
│
├── prisma.config.ts           # Prisma 7 config raíz (schema path, migrations)
│
├── src/
│   ├── app.ts                 # Configuración de Express
│   ├── server.ts              # Punto de entrada (bootstrap)
│   │
│   ├── __tests__/
│   │   ├── integration/       # Tests de integración (Supertest)
│   │   ├── unit/              # Tests unitarios (Jest)
│   │   └── utils/             # Helpers de testing
│   │
│   ├── config/
│   │   ├── env.ts             # Variables de entorno tipadas
│   │   └── prisma.ts          # Singleton del PrismaClient + adapter-libsql
│   │
│   ├── middlewares/
│   │   ├── auth.middleware.ts       # Verifica JWT
│   │   ├── roleGuard.middleware.ts  # Valida roles (RBAC)
│   │   ├── validate.middleware.ts   # Valida body/params/query con Zod
│   │   ├── error.middleware.ts      # Manejador global de errores
│   │   └── notFound.middleware.ts   # 404 handler
│   │
│   ├── routes/
│   │   ├── index.ts                 # Agregador de rutas + GET /api
│   │   ├── auth.routes.ts           # /api/auth/*
│   │   ├── product.routes.ts        # /api/products/*
│   │   ├── order.routes.ts          # /api/orders/*
│   │   └── report.routes.ts         # /api/reports/*
│   │
│   ├── controllers/
│   │   ├── auth.controller.ts
│   │   ├── product.controller.ts
│   │   ├── order.controller.ts
│   │   └── report.controller.ts
│   │
│   ├── services/
│   │   ├── auth.service.ts
│   │   ├── product.service.ts
│   │   └── order.service.ts
│   │
│   ├── validators/
│   │   ├── auth.schema.ts
│   │   ├── product.schema.ts
│   │   └── order.schema.ts
│   │
│   ├── utils/
│   │   ├── AppError.ts              # Clase de error personalizada
│   │   ├── catchAsync.ts            # Wrapper async para controllers
│   │   ├── hash.ts                  # bcrypt helpers
│   │   └── jwt.ts                   # sign / verify
│   │
│   └── types/
│       └── express.d.ts             # Extensión de Request con user
│
├── .env                              # Variables de entorno
├── .env.example                      # Plantilla de variables
├── .gitignore
├── package.json
├── tsconfig.json
├── nodemon.json
└── README.md
```

---

## 4. Descripción de Capas

### 4.1 Capa de Configuración (`config/`)

Centraliza todas las dependencias externas y configuraciones globales.

| Archivo | Responsabilidad |
|---------|-----------------|
| `env.ts` | Valida y tipa `process.env` con Zod. Lanza error al inicio si faltan variables críticas. |
| `prisma.ts` | Expone una **única instancia** (singleton) de `PrismaClient` con `@prisma/adapter-libsql` para evitar saturar conexiones. |

**Patrón Singleton en Prisma (Prisma 7 + adapter-libsql):**
```typescript
// src/config/prisma.ts
import { PrismaClient } from '@prisma/client';
import { PrismaLibSql } from '@prisma/adapter-libsql';
import { env } from './env.js';
import path from 'path';

const adapter = new PrismaLibSql({
  url: `file:${path.resolve(process.cwd(), 'prisma', 'dev.db')}`,
});

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
    log: env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  });

export default prisma;
```

> 💡 **Prisma 7 Config:** La URL de conexión se define en `prisma.config.ts` (raíz) y `prisma/prisma.config.ts` usando `defineConfig` de `@prisma/config`. El `schema.prisma` ya no contiene `url = env(...)` — esto simplifica el esquema y centraliza la configuración.

### 4.2 Capa de Rutas (`routes/`)

**Responsabilidad única:** definir endpoints HTTP y delegar a controllers.  
**Regla de oro:** ❌ Cero lógica de negocio. ❌ Cero acceso a BD.

```typescript
// src/routes/product.routes.ts
import { Router } from 'express';
import { authMiddleware } from '../middlewares/auth.middleware';
import { roleGuard } from '../middlewares/roleGuard.middleware';
import { validate } from '../middlewares/validate.middleware';
import { createProductSchema } from '../validators/product.schema';
import * as productController from '../controllers/product.controller';

const router = Router();

router.get('/', authMiddleware, productController.getAll);
router.post('/',
  authMiddleware,
  roleGuard(['ADMIN']),
  validate(createProductSchema),
  productController.create
);

export default router;
```

### 4.3 Capa de Controladores (`controllers/`)

**Responsabilidades:**
1. Extraer datos de `req` (body, params, query).
2. Invocar el servicio correspondiente.
3. Retornar respuesta HTTP con código semántico.
4. **NUNCA** capturar errores con `try/catch` locales (delega al `errorHandler`).

**Patrón `catchAsync`** para propagar errores limpiamente:

```typescript
// src/utils/catchAsync.ts
import { Request, Response, NextFunction } from 'express';

export const catchAsync = (fn: Function) =>
  (req: Request, res: Response, next: NextFunction) =>
    Promise.resolve(fn(req, res, next)).catch(next);
```

**Ejemplo de controller:**
```typescript
// src/controllers/product.controller.ts
export const create = catchAsync(async (req: Request, res: Response) => {
  const product = await productService.create(req.body);
  res.status(201).json({ status: 'success', data: { product } });
});
```

### 4.4 Capa de Servicios (`services/`)

**Corazón de la aplicación.** Contiene toda la lógica de negocio, reglas, transacciones y orquestación.

| Servicio | Responsabilidades Clave |
|----------|-------------------------|
| `AuthService` | Hash de contraseñas (bcryptjs), generación/verificación JWT, validación de credenciales. |
| `ProductService` | CRUD de productos, filtros por categoría, consulta de bajo stock, validación de SKU único. |
| `OrderService` | **Lógica transaccional crítica** con `prisma.$transaction`, validación de stock, reintegro en cancelación. |

### 4.5 Capa de Validadores (`validators/`)

Esquemas Zod que definen contratos de entrada estrictos.

```typescript
// src/validators/product.schema.ts
import { z } from 'zod';

export const createProductSchema = z.object({
  name: z.string().min(2).max(100),
  sku: z.string().min(3).max(50),
  stock: z.number().int().min(0),
  minStock: z.number().int().min(0),
  price: z.number().positive(),
  categoryId: z.string().uuid(),
});
```

### 4.6 Capa de Persistencia (Prisma)

Acceso a datos exclusivamente a través del cliente Prisma. Se evita el SQL plano.

---

## 5. Flujo de Autenticación JWT

```
CLIENT                    SERVER                    DATABASE
  │                          │                          │
  │ POST /api/auth/register  │                          │
  │ {email, password, role}  │                          │
  │────────────────────────> │                          │
  │                          │ hash(password) + bcrypt  │
  │                          │─────────────────────────>│
  │                          │<─────────────────────────│
  │<────── 201 Created ──────│                          │
  │                          │                          │
  │ POST /api/auth/login     │                          │
  │─────────────────────────>│                          │
  │                          │ SELECT user by email     │
  │                          │─────────────────────────>│
  │                          │<─────────────────────────│
  │                          │ bcrypt.compare()         │
  │                          │ jwt.sign({id, role})     │
  │<────── { token } ────────│                          │
  │                          │                          │
  │ GET /api/products        │                          │
  │ Authorization: Bearer X  │                          │
  │─────────────────────────>│                          │
  │                          │ authMiddleware.verify()  │
  │                          │ req.user = decoded       │
  │<────── 200 {data} ───────│                          │
```

**Payload del JWT:**
```typescript
{
  id: string;      // UUID del usuario
  email: string;   // Identificador
  role: 'ADMIN' | 'OPERATOR';
  iat: number;     // Issued at
  exp: number;     // Expiration (ej: 24h)
}
```

---

## 6. Flujo Transaccional de Pedidos

El flujo más crítico del sistema. Garantiza **atomicidad** mediante `prisma.$transaction`.

```
┌──────────────────────────────────────────────────────────────────┐
│                  POST /api/orders                                │
│  body: { items: [{ productId, quantity }, ...] }                 │
└───────────────────────────┬──────────────────────────────────────┘
                            ▼
              ┌─────────────────────────────┐
              │  BEGIN TRANSACTION (Prisma) │
              └─────────────┬───────────────┘
                            ▼
              ┌─────────────────────────────┐
              │ 1. Obtener productos y sus  │
              │    stocks actuales          │
              └─────────────┬───────────────┘
                            ▼
              ┌─────────────────────────────┐
              │ 2. ¿Stock suficiente para   │
              │    TODOS los items?         │
              └──────┬──────────────┬───────┘
                     │              │
                    SI             NO
                     │              │
                     ▼              ▼
       ┌──────────────────┐   ┌──────────────────────┐
       │ 3. Descontar     │   │ throw AppError(400)  │
       │    stock de cada │   │ "Stock insuficiente  │
       │    producto      │   │  para producto X"    │
       └────────┬─────────┘   └──────────┬───────────┘
                │                        │
                ▼                        ▼
       ┌──────────────────┐   ┌──────────────────────┐
       │ 4. Crear Order   │   │     ROLLBACK         │
       │    status=PENDING│   │  (automático)        │
       └────────┬─────────┘   └──────────┬───────────┘
                │                        │
                ▼                        │
       ┌──────────────────┐              │
       │ 5. Crear N       │              │
       │    OrderItems    │              │
       │    con           │              │
       │    priceAtOrder  │              │
       └────────┬─────────┘              │
                │                        │
                ▼                        ▼
       ┌──────────────────┐   ┌──────────────────────┐
       │ COMMIT           │   │ Response: 400 Error  │
       │ Response: 201    │   │                      │
       └──────────────────┘   └──────────────────────┘
```

**Cancelación con reintegro de stock:**
```typescript
await prisma.$transaction(async (tx) => {
  const order = await tx.order.findUnique({
    where: { id },
    include: { items: true }
  });

  if (order.status !== 'PENDING') {
    throw new AppError('Solo se pueden cancelar pedidos pendientes', 400);
  }

  // Reintegrar stock
  for (const item of order.items) {
    await tx.product.update({
      where: { id: item.productId },
      data: { stock: { increment: item.quantity } }
    });
  }

  // Cambiar estado
  return tx.order.update({
    where: { id },
    data: { status: 'CANCELLED' }
  });
});
```

---

## 7. Middlewares

### 7.1 Pipeline de Middlewares

El orden de ejecución en Express es **crítico**:

```typescript
// src/app.ts
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// Rutas
app.use('/api', routes);

// Post-rutas
app.use(notFoundHandler);
app.use(errorHandler);   // ⚠️ Siempre al final, con 4 parámetros
```

### 7.2 Middleware de Autenticación

```typescript
// src/middlewares/auth.middleware.ts
export const authMiddleware = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return next(new AppError('Token no proporcionado', 401));
  }
  try {
    const decoded = verifyJWT(header.split(' ')[1]);
    req.user = decoded;   // Tipado vía src/types/express.d.ts
    next();
  } catch {
    next(new AppError('Token inválido o expirado', 401));
  }
};
```

### 7.3 Middleware de Autorización (RBAC)

```typescript
// src/middlewares/roleGuard.middleware.ts
export const roleGuard = (allowedRoles: Role[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return next(new AppError('Acceso denegado: privilegios insuficientes', 403));
    }
    next();
  };
};
```

### 7.4 Middleware de Validación (Zod)

Acepta un segundo parámetro opcional `source` que indica qué parte del request validar:

| `source` | Parte validada | Uso típico |
|----------|---------------|------------|
| `"body"` (default) | `req.body` | POST / PUT / PATCH |
| `"query"` | `req.query` | Filtros en GET |
| `"params"` | `req.params` | Parámetros de ruta |

```typescript
// src/middlewares/validate.middleware.ts
export const validate = (
  schema: ZodSchema,
  source: ValidateSource = "body",
) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const data = req[source];
    const result = schema.safeParse(data);
    if (!result.success) {
      return next(new AppError(
        `Validación fallida: ${result.error.errors.map(e => e.message).join(', ')}`,
        400
      ));
    }
    req.body = result.data;   // Datos saneados
    next();
  };
};

// Ejemplo de uso con query params:
// validate(productQuerySchema, "query")
```

---

## 8. Manejo de Errores

### 8.1 Clase `AppError`

```typescript
// src/utils/AppError.ts
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly status: string;

  constructor(message: string, statusCode: number = 500) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}
```

### 8.2 Error Handler Global

```typescript
// src/middlewares/error.middleware.ts
export const errorHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      status: err.status,
      message: err.message,
    });
  }

  // Errores de Prisma
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      return res.status(409).json({
        status: 'fail',
        message: 'Violación de unicidad: el registro ya existe',
      });
    }
  }

  // Error inesperado (no operacional)
  console.error('ERROR 💥', err);
  res.status(500).json({
    status: 'error',
    message: 'Error interno del servidor',
  });
};
```

### 8.3 Matriz de Códigos HTTP

| Código | Significado | Uso |
|--------|-------------|-----|
| `200` | OK | GET, PATCH, PUT exitosos |
| `201` | Created | POST exitoso |
| `400` | Bad Request | Validación fallida, stock insuficiente |
| `401` | Unauthorized | Sin token o token inválido |
| `403` | Forbidden | Sin permisos (roleGuard) |
| `404` | Not Found | Recurso inexistente |
| `409` | Conflict | Duplicado (SKU, email) |
| `500` | Internal Server Error | Errores no operacionales |

---

## 9. Decisiones de Arquitectura (ADR)

### ADR-001: Elección de SQLite sobre PostgreSQL

| Aspecto | Decisión |
|---------|----------|
| **Contexto** | El enunciado permite SQLite o PostgreSQL. |
| **Decisión** | Usar **SQLite** como motor de BD. |
| **Justificación** | 1) Simplifica la entrega (archivo único `dev.db`). 2) Cero dependencias de infraestructura (no requiere servidor de BD externo). 3) Suficiente para el volumen de datos de un examen académico. 4) Prisma abstrae el motor; migrar a PostgreSQL en producción es trivial. |
| **Trade-offs** | Limitaciones en concurrencia alta (no aplica al caso de uso). |

### ADR-002: Uso de Zod sobre validación manual

| Aspecto | Decisión |
|---------|----------|
| **Contexto** | Zod es recomendado pero opcional. |
| **Decisión** | Implementar **Zod** como librería de validación. |
| **Justificación** | 1) Inferencia automática de tipos TypeScript. 2) Esquemas declarativos y legibles. 3) Integración nativa con middleware. 4) Reduce bugs por datos mal formados. |

### ADR-003: Patrón Singleton para PrismaClient

| Aspecto | Decisión |
|---------|----------|
| **Contexto** | PrismaClient debe instanciarse de forma controlada. |
| **Decisión** | Exportar una única instancia desde `config/prisma.ts`. |
| **Justificación** | Evita crear múltiples conexiones simultáneas que agoten el pool, especialmente crítico en desarrollo con hot-reload (nodemon). |

### ADR-004: Transacciones con callback vs array

| Aspecto | Decisión |
|---------|----------|
| **Contexto** | Prisma ofrece dos APIs para transacciones. |
| **Decisión** | Usar **interactive transactions** (`$transaction(async (tx) => {...})`). |
| **Justificación** | Permite lógica condicional entre operaciones (ej: validar stock antes de descontar), imposible con el enfoque de array. |

---

## 10. Convenciones de Código

### 10.1 Nomenclatura

| Elemento | Convención | Ejemplo |
|----------|------------|---------|
| Archivos | `kebab-case` + sufijo de capa | `auth.service.ts`, `roleGuard.middleware.ts` |
| Variables/Funciones | `camelCase` | `createProduct`, `userRole` |
| Clases | `PascalCase` | `AppError`, `OrderService` |
| Constantes | `UPPER_SNAKE_CASE` | `JWT_SECRET`, `DEFAULT_MIN_STOCK` |
| Tipos/Interfaces | `PascalCase` + sufijo | `CreateProductDTO`, `AuthPayload` |
| Variables de entorno | `UPPER_SNAKE_CASE` | `DATABASE_URL`, `JWT_EXPIRES_IN` |

### 10.2 Formato de Respuesta API

**Éxito:**
```json
{
  "status": "success",
  "data": {
    "product": { ... }
  }
}
```

**Error:**
```json
{
  "status": "fail",
  "message": "Stock insuficiente para el producto SKU-123"
}
```

### 10.3 Scripts NPM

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

## ✅ Checklist de Calidad Arquitectónica

- [ ] Separación estricta Routes → Controllers → Services → Prisma.
- [ ] Ningún controller accede directamente a `prisma`.
- [ ] Ningún servicio conoce de `Request`/`Response` de Express.
- [ ] Todos los errores pasan por `errorHandler` global.
- [ ] Validación con Zod en el 100% de endpoints con body.
- [ ] Transacciones con `$transaction` en creación y cancelación de pedidos.
- [ ] Tipado estricto (`strict: true` en `tsconfig.json`).
- [ ] Variables de entorno validadas al arranque.
- [ ] JWT con expiración y refresh opcional.
- [ ] `.env` excluido del versionamiento (`.gitignore`).

