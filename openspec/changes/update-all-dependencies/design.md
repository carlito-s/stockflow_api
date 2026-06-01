# Design: Update All Dependencies

## Technical Approach

Serial migration in 5 ordered steps, each verified by `tsc --noEmit` before proceeding. No feature changes — pure mechanical upgrades. Each step commits separately for clean `git revert` rollback per dependency group.

## Architecture Decisions

### Decision: TypeScript 6 defaults — explicit override, not implicit adoption

| Option | Tradeoff | Decision |
|--------|----------|----------|
| Accept TS 6 new defaults (target=es2025, module=esnext) | Forces Node 24+ ESM mode, breaks current CJS-compat output | ❌ Rejected |
| Keep all existing settings explicit | Slightly more config, zero behavioral surprise | ✅ Chosen |
| **Rationale**: The project explicitly targets `ES2022` and `NodeNext` module resolution. TS 6 changes these defaults. Making them explicit ensures the next reader sees intent, not accident. Add `"types": ["node"]` because TS 6 defaults to `types: []` (no auto-discovery of `@types/node`). |

### Decision: Express 5 — bump `@types/express` alongside, smoke-test endpoints

| Option | Tradeoff | Decision |
|--------|----------|----------|
| Remove `@types/express` (Express 5 ships own types) | Risk of missing peer-dependency compat with other `@types/*` | ❌ Rejected |
| Bump `@types/express` to 5.x | Explicit type-source alignment, safe fallback | ✅ Chosen |
| **Rationale**: Express 5 includes its own declarations, but keeping `@types/express@5` provides an explicit upgrade path and avoids silent type-resolution changes. No removed APIs (`res.json(obj, status)`, `app.del()`, etc.) are used in the codebase — verified via grep. |

### Decision: Prisma 7 — extract `datasource.url` to dedicated config file

| Option | Tradeoff | Decision |
|--------|----------|----------|
| Keep URL in schema.prisma | Prisma 7 warns on inline `url`, will eventually error | ❌ Rejected |
| Create `prisma/prisma.config.ts` | One new file, standard Prisma 7 migration path | ✅ Chosen |
| **Rationale**: Prisma 7 mandates `defineConfig()` for datasource configuration. The project already uses `dotenv` for env loading, so the config file is minimal boilerplate. No Prisma Client query changes needed — the runtime API is backward-compatible. |

### Decision: Zod 4 — `message` → `error` in refine(), leave all shorthand strings intact

| Option | Tradeoff | Decision |
|--------|----------|----------|
| Replace ALL string message args with `{ error: "..." }` | Unnecessary churn — shorthand strings still work in Zod 4 | ❌ Rejected |
| Replace only `.refine({ message })` patterns | Precise, minimal impact, matches Zod 4 breaking changes | ✅ Chosen |
| **Rationale**: Zod 4 only breaks `{ message }` in refinement callbacks (`.refine()` and `.superRefine()`). Shorthand string arguments to `.min()`, `.max()`, `.email()`, etc. remain unchanged. The codebase has exactly 2 `.refine()` calls with `{ message }` — both in validators. |

## Migration Order

```
Step 1: TypeScript 5.7 → 6.0.2 (tsconfig, @types/node)
    │
Step 2: Safe patches (nodemon, tsx — no API changes)
    │
Step 3: Express 4 → 5 + Prisma 6 → 7 (parallel, zero shared deps)
    │
Step 4: Zod 3 → 4 (delicate schema changes — last code change)
    │
Step 5: dotenv 16 → 17 (trivial, last)
    │
Verify: npm run build && smoke-test all 5 API endpoints
```

## File Changes

| File | Action | Description |
|------|--------|-------------|
| `package.json` | Modify | Bump versions for all packages requiring update |
| `tsconfig.json` | Modify | Add `"types": ["node"]` explicit setting |
| `prisma/schema.prisma` | Modify | Remove `url = env("DATABASE_URL")` from datasource block |
| `prisma/prisma.config.ts` | **Create** | Prisma 7 `defineConfig()` with datasource URL from env |
| `src/config/env.ts` | Modify | Add `{ quiet: true }` to `dotenv.config()` call |
| `src/validators/product.schema.ts` | Modify | Zod 4: `message` → `error` in `refine()` |
| `src/validators/order.schema.ts` | Modify | Zod 4: `message` → `error` in `refine()` |

## File Diffs

### 1. `package.json` — version bumps

```diff
  "dependencies": {
-   "@prisma/client": "^6.19.3",
+   "@prisma/client": "^7.6.0",
    "bcryptjs": "^3.0.2",
    "cors": "^2.8.5",
-   "dotenv": "^16.4.7",
+   "dotenv": "^17.4.2",
-   "express": "^4.21.2",
+   "express": "^5.2.0",
    "jsonwebtoken": "^9.0.2",
    "morgan": "^1.10.0",
-   "zod": "^3.24.2"
+   "zod": "^4.0.1"
  },
  "devDependencies": {
    "@types/bcryptjs": "^2.4.6",
    "@types/cors": "^2.8.17",
-   "@types/express": "^4.17.21",
+   "@types/express": "^5.0.0",
    "@types/jsonwebtoken": "^9.0.7",
    "@types/morgan": "^1.9.9",
    "@types/node": "^22.10.5",
-   "nodemon": "^3.1.9",
+   "nodemon": "^3.4.6",
-   "prisma": "^6.19.3",
+   "prisma": "^7.6.0",
-   "tsx": "^4.19.2",
+   "tsx": "^4.19.3",
-   "typescript": "^5.7.3"
+   "typescript": "^6.0.2"
  }
```

### 2. `tsconfig.json` — add `types: ["node"]`

```diff
  "compilerOptions": {
    // Compilación
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "lib": ["ES2022"],
    "outDir": "./dist",
    "rootDir": "./src",
    
    // Tipado Estricto
    "strict": true,
    "noUncheckedIndexedAccess": true,
    
    // Interoperabilidad
    "esModuleInterop": true,
    "resolveJsonModule": true,
    "forceConsistentCasingInFileNames": true,
    
+   // TypeScript 6: explicit — TS 6 defaults to types:[]
+   "types": ["node"],
    
    // Debugging y Documentación
    "sourceMap": true,
    "declaration": true,
    "declarationMap": true,
    
    // Rendimiento
    "skipLibCheck": true,
    "isolatedModules": true
  },
```

### 3. `prisma/schema.prisma` — remove `url` from datasource

```diff
  datasource db {
    provider = "sqlite"
-   url      = env("DATABASE_URL")
  }
```

### 4. `prisma/prisma.config.ts` — new file

```ts
import { defineConfig, env } from '@prisma/config'
import 'dotenv/config'

export default defineConfig({
  datasource: { url: env('DATABASE_URL') },
})
```

### 5. `src/config/env.ts` — dotenv quiet mode

```diff
  import { z } from "zod";
  import dotenv from "dotenv";

- dotenv.config();
+ dotenv.config({ quiet: true });
```

### 6. `src/validators/product.schema.ts` — Zod 4 refine()

```diff
  .refine((data) => Object.keys(data).length > 0, {
-   message: "Debe proporcionar al menos un campo para actualizar",
+   error: "Debe proporcionar al menos un campo para actualizar",
  });
```

### 7. `src/validators/order.schema.ts` — Zod 4 refine()

```diff
  .refine(
    (items) => {
      const productIds = items.map((i) => i.productId);
      return new Set(productIds).size === productIds.length;
    },
-   { message: "No se permiten productos duplicados en el mismo pedido" },
+   { error: "No se permiten productos duplicados en el mismo pedido" },
  ),
```

## Interfaces / Contracts

No new interfaces or contracts. The `ZodSchema` type import in `validate.middleware.ts` resolves from `zod` — Zod 4 exports the same type name.

**Risk note**: `validate.middleware.ts` accesses `result.error.errors` (line 20). In Zod 4, `ZodError.errors` is an alias for `.issues` — confirm it still exists after the update. If removed, change `.errors` → `.issues`.

## Testing Strategy

| Layer | What to Test | Approach |
|-------|-------------|----------|
| Build | TypeScript compilation | `npm run build` — must exit 0 |
| Unit (manual) | All Zod schemas parse correctly | `tsx -e` quick-check each validator with valid + invalid input |
| Integration (manual) | All 5 API endpoints respond correctly | Run `tests/api.http` HTTP collection against dev server |
| Prisma | Client generates + queries work | `npx prisma generate` then `tsx prisma/seed.ts` |
| Runtime | dotenv loads without warnings | Start server, verify no startup noise |

## Migration / Rollout

No data migration. No feature flags. Each step commits separately:

```
commit 1: "chore(deps): bump typescript to 6.0.2 + tsconfig"
commit 2: "chore(deps): bump safe-patch packages (nodemon, tsx)"
commit 3: "chore(deps): bump express to 5.2.0 + @types/express"
commit 4: "chore(deps): bump prisma to 7.6.0 + prisma.config.ts"
commit 5: "chore(deps): bump zod to 4.0.1"
commit 6: "chore(deps): bump dotenv to 17.4.2"
```

Rollback: `git revert <commit-hash>` per step, or `git reset --hard HEAD~N` for the full change.

## Open Questions

- [ ] Does `result.error.errors` still exist in Zod 4's `ZodError`? If removed, `validate.middleware.ts` needs `.errors` → `.issues`.
- [ ] Does Prisma 7 `@prisma/client` export `PrismaClient` with the same constructor signature? Current code passes `log` array in constructor — confirm this is unchanged.
