# Tests — StockFlow API

## Stack

- **Jest** + **ts-jest** (TypeScript 6)
- **Supertest** (integración HTTP)
- **SQLite** (base de datos de test)

## Estructura

```
src/__tests__/
├── integration/          # Tests de extremo a extremo (HTTP → DB)
│   ├── auth.test.ts
│   ├── health.test.ts
│   ├── orders.test.ts
│   ├── products.test.ts
│   └── reports.test.ts
├── unit/                 # Tests de servicios con Prisma mockeado
│   └── services/
│       ├── auth.service.test.ts
│       ├── order.service.test.ts
│       └── product.service.test.ts
└── utils/
    ├── factories.ts      # Builders de datos de prueba
    ├── globalSetup.ts    # Setup global: crea BD y corre migraciones
    └── setup.ts          # bootstrapTest: app + Prisma + limpieza por test
```

## Cómo correr los tests

```bash
# Todos los tests
bun run test

# En modo watch (vuelve a correr al cambiar archivos)
bun run test:watch

# Con cobertura
bun run test:coverage
```

## Configuración

Las variables de entorno de test están en `.env.test` (se cargan automáticamente via Jest `setupFiles`):

| Variable               | Descripción                        |
| ---------------------- | ---------------------------------- |
| `DATABASE_URL`         | Ruta a la base SQLite de test      |
| `JWT_SECRET`           | Secreto para firmar tokens JWT     |
| `BCRYPT_SALT_ROUNDS`   | Salt rounds (4 en test, más rápido) |
| `NODE_ENV`             | `test`                             |

La base de datos `prisma/test.db` se crea automáticamente antes de correr los tests y se descarta al terminar.

## Tests de integración

Usan **Supertest** para hacer requests HTTP reales contra la app. Cada archivo:

1. Obtiene `app` y `prisma` de `bootstrapTest()`
2. Trunca todas las tablas antes de arrancar (estado limpio por archivo)
3. Crea los datos que necesita vía `factories.ts`
4. Hace requests HTTP y verifica status + body

La autenticación se prueba generando tokens JWT reales con la misma función `signJWT()` que usa la app.

## Tests unitarios

Los servicios se testean con **Prisma mockeado**. No tocan la base de datos real. Cada test:

1. Mockea `prisma` (el cliente importado desde `src/config/prisma.ts`)
2. Llama al método del servicio directamente
3. Verifica que llame a Prisma con los parámetros correctos
4. Verifica la respuesta o error

## Fábricas (factories.ts)

Funciones builder que crean datos de prueba válidos con valores por defecto:

| Factory          | Descripción                        |
| ---------------- | ---------------------------------- |
| `buildUser()`    | Usuario con rol y credenciales     |
| `buildCategory()`| Categoría de producto              |
| `buildProduct()` | Producto con SKU, precio, stock    |
| `buildOrder()`   | Order sin items                    |
| `buildOrderItem` | Item de orden con producto y precio |

Todas aceptan un objeto parcial para sobreescribir campos específicos.

## Bases de datos

- **dev.db**: base de desarrollo normal (no la tocan los tests)
- **test.db**: se crea desde cero cada vez que corrés `bun run test`

Los tests **no modifican** `dev.db`.
