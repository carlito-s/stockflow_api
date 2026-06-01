# Delta Specs: Documentation Audit (docs-audit)

**Change**: docs-audit
**Date**: 2026-05-31

## Overview

This is a **pure documentation maintenance** change — no behavioral specs exist for documentation. All changes are content corrections to 4 documentation files and `openspec/config.yaml` to reflect the actual project state after the `update-all-dependencies` change and addition of endpoints/testing infrastructure.

---

## 1. README.md — Requirements

### 1.1 Badges (lines 9-15)

**Changes required:**
- Line 9: Remove Node.js version badge (no `engine` field in `package.json`)
- Line 10: TypeScript 5.x → 6.x (actual: `^6.0.2`)
- Line 11: Express 4.x → 5.x (actual: `^5.2.0`)
- Line 12: Prisma 5.x → 7.x (actual: `^7.6.0`)
- Keep SQLite, JWT, License badges unchanged

**Verification:** All 6 remaining badges reference correct versions. Node.js badge removed.

### 1.2 Stack Table (lines 78-89)

**Changes required:**
- Express: 4.x → 5.x
- TypeScript: 5.x → 6.x
- Prisma: 5.x → 7.x
- Zod: 3.x → 4.x
- Dev Tools: Change `ts-node` to `tsx` (actual: `tsx ^4.19.3`)
- Add Testing row: `Jest + Supertest` with versions `^29.7.0` / `^7.1.0` and purpose "Integration and unit tests"

**Verification:** All 7 technology rows (after adding Testing) show correct versions. No mention of `ts-node` remains.

### 1.3 Directory Tree (lines 139-174)

**Changes required:**
- Remove `tests/` directory entry (lines 165-167) — physical directory `src/__tests__/` exists instead
- Add `src/__tests__/` directory under `src/` with sub-entries: `integration/`, `unit/`, `utils/`
- Remove `src/types/` individual file entries (`user.types.ts`, `product.types.ts`, `order.types.ts`) — only `express.d.ts` exists
- Remove `src/config/constants.ts` entry — no such file exists in actual source
- Add `prisma.config.ts` at root level
- Verify all other entries match actual filesystem

**Verification:** Tree matches `tree /F` output. No dead entries.

### 1.4 Endpoints Table (lines 267-294)

**Changes required:**
- Under "Rutas Protegidas": Add `GET /api/products/:id` (protected, ADMIN+OPERATOR, GET product by ID)
- Under "Rutas Protegidas": Add `GET /api/orders` (protected, ADMIN+OPERATOR, list orders with optional `?status=`)
- Consider adding informational note about `GET /health` (unauthenticated) and `GET /api` (unauthenticated, returns API info)
- Current entries are correct — no removals needed

**Verification:** All 11 endpoints listed. No endpoint in source routes missing from table.

### 1.5 Curl Example Reference (line 381)

**Change required:**
- Change `tests/api.http` reference to `src/__tests__/README.md` or remove the reference entirely — file is now `src/__tests__/README.md`

**Verification:** No reference to deleted `tests/` directory.

### 1.6 Scripts Table (lines 252-263)

**Change required:**
- Add `npm test` / `npm run test`
- Add `npm run test:watch`
- Add `npm run test:coverage`
- Verify `npm run db:seed` mentions `tsx` (not `ts-node`)

**Verification:** All 12 scripts from `package.json` present.

---

## 2. docs/ARCHITECTURE.md — Requirements

### 2.1 Directory Tree — Section 3 (lines 97-166)

**Changes required:**
- Remove `config/constants.ts` (line 112)
- Remove `user.types.ts`, `product.types.ts`, `order.types.ts` (lines 151-154) — keep only `express.d.ts`
- Remove `tests/` and `orders.http` (lines 156-157) — this directory no longer exists
- Add `src/__tests__/` with sub-directories
- Add `prisma/prisma.config.ts` under `prisma/`

**Verification:** Tree matches actual filesystem.

### 2.2 NPM Scripts — Section 10.3 (lines 627-642)

**Complete replacement required.**

Current content references `prisma:generate`, `prisma:migrate`, `prisma:seed`, `prisma:studio` with `ts-node`. Replace with actual scripts:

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

**Verification:** All 12 scripts match `package.json` exactly.

### 2.3 Config Section — Prisma Snippet (lines 183-192)

**Changes required:**
- Replace snippet to show `@prisma/adapter-libsql` usage
- Add note/mention of `prisma.config.ts` and `prisma/prisma.config.ts`

Actual code:
```typescript
import { PrismaClient } from "@prisma/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";

const adapter = new PrismaLibSql({
  url: `file:${path.resolve(process.cwd(), "prisma", "dev.db")}`,
});

const prisma = new PrismaClient({ adapter, log: [...] });
export default prisma;
```

**Verification:** Snippet shows adapter-libsql import and usage.

### 2.4 Validate Middleware — Section 7.4 (lines 463-480)

**Changes required:**
- Add note that `validate()` accepts a second `source` parameter: `"body"` (default), `"query"`, or `"params"`
- Mention usage like `validate(productQuerySchema, "query")`

Actual signature: `validate(schema: ZodSchema, source: ValidateSource = "body")`

**Verification:** Documentation mentions the `source` parameter with valid values.

---

## 3. docs/DATABASE.md — Requirements

### 3.1 Header (line 3)

**Change:** "Prisma 5.x" → "Prisma 7.x"

### 3.2 Schema Snippet — Datasource Block (lines 139-142)

**Changes required:**
- Remove `url = env("DATABASE_URL")` — this is now in `prisma/prisma.config.ts`
- Match actual `schema.prisma`: only `provider = "sqlite"`

**Verification:** Schema snippet matches actual `prisma/schema.prisma` exactly.

### 3.3 NPM Scripts — Section 7.3 (lines 393-405)

**Complete replacement required.** Same as ARCHITECTURE.md — replace with actual scripts from `package.json`:
- Remove `db:deploy` (not in package.json)
- Change seed runner from `ts-node` to `tsx`
- Add test scripts (`test`, `test:watch`, `test:coverage`)

### 3.4 Seed Config — Section 8 (lines 580-587)

**Change:** `"seed": "ts-node prisma/seed.ts"` → `"seed": "tsx prisma/seed.ts"`

### 3.5 Low-Stock Query — Section 9.2 (lines 603-629)

**Change:** Rewrite to reflect actual implementation approach.

Actual code in `src/services/product.service.ts`:
```typescript
async getLowStock() {
  const allProducts = await prisma.product.findMany({
    include: { category: true },
  });
  const lowStock = allProducts.filter((p) => p.stock <= p.minStock);
  return { count: lowStock.length, products: lowStock };
}
```

The doc SHOULD show this service method approach (filter in memory, acceptable for small volumes) instead of the incorrect `prisma.product.fields.minStock` example.

### 3.6 Prisma Import/Usage (throughout)

- Update Prisma import snippets to show `@prisma/client` and `@prisma/adapter-libsql`
- The `prisma.ts` config file import pattern should reference the actual singleton

---

## 4. docs/API_REFERENCE.md — Requirements

### 4.1 Add GET /api (new section)

- **Method:** `GET`
- **Path:** `/api`
- **Auth:** ❌ No requerida
- **Description:** Returns API information (name, version, description, available endpoints)
- **Response 200:** `{ name, version, description, endpoints: { health, auth, products, orders, reports } }`

### 4.2 Add GET /api/products/:id (new section under Products)

- **Method:** `GET`
- **Path:** `/api/products/:id`
- **Auth:** ✅ Requerida
- **RBAC:** ADMIN y OPERATOR
- **Path Params:** `id` (UUID)
- **Response 200:** Product object with category
- **Response 404:** Product not found

### 4.3 Add GET /api/orders (new section under Orders)

- **Method:** `GET`
- **Path:** `/api/orders`
- **Auth:** ✅ Requerida
- **RBAC:** ADMIN y OPERATOR
- **Query Params:** `?status=PENDING|DISPATCHED|CANCELLED` (optional)
- **Response 200:** Array of orders with items

### 4.4 Add GET /health (new section)

- **Method:** `GET`
- **Path:** `/health`
- **Auth:** ❌ No requerida
- **Description:** Health check endpoint
- **Response 200:** `{ status: "OK", message, timestamp }`

### 4.5 Update GET /api/products — Query Params (Section 3.1, lines 124-128)

**Change:** Add `search` query parameter:
| `search` | string | Filtrar por nombre o SKU (búsqueda textual) |

### 4.6 Table of Contents (lines 9-15)

**Change:** Verify TOC sections match actual document structure after additions.

---

## 5. openspec/config.yaml — Requirements

### 5.1 Line 5 — Express version

**Change:** `Express 4.x` → `Express 5.x`

### 5.2 Line 5 — Prisma version

**Change:** `Prisma 6.x` → `Prisma 7.x`

### 5.3 Line 5 — TypeScript version

**Change:** `TypeScript 5.7` → `TypeScript 6.x`

### 5.4 Line 8 — Zod version

**Change:** `Zod 3.x` → `Zod 4.x`

### 5.5 Line 9 — Testing status

**Change:**
- From: `Testing: No automated tests; manual HTTP collection only (tests/api.http)`
- To: `Testing: Jest + Supertest integration and unit tests`

---

## 6. Implementation Order

The suggested implementation order minimizes conflicts:
1. `openspec/config.yaml` — simplest, no cross-references
2. `docs/DATABASE.md` — self-contained
3. `docs/ARCHITECTURE.md` — self-contained
4. `docs/API_REFERENCE.md` — self-contained
5. `README.md` — depends on verifying all other docs match

Each file SHOULD be a separate commit for clean reviewability.

---

## 7. Verification Checklist

- [ ] `npm test` still passes after all changes
- [ ] `tree /F` output matches directory trees in README.md and ARCHITECTURE.md
- [ ] Every version string across all docs matches `package.json`
- [ ] Every endpoint in `src/routes/` is documented in README.md or API_REFERENCE.md
- [ ] No reference to `ts-node`, `tests/`, `constants.ts`, or individual type files remains
- [ ] `prisma.config.ts` and `prisma/prisma.config.ts` are referenced where relevant
- [ ] `config.yaml` context block has no stale version strings
- [ ] `grep` for `tests/api.http` across all docs returns zero matches
