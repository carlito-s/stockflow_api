# Design: Testing Setup

## Technical Approach

Jest 29 + ts-jest with ESM moduleNameMapper (`.js` → `.ts`). Test DB at `prisma/test.db` via `.env.test`. Integration tests: Supertest against real Express app with real test DB. Unit tests: `jest.mock` for Prisma isolation. `--runInBand` to prevent SQLite concurrent-write corruption. Only prod code change is refactoring `prisma.ts` to use `env.DATABASE_URL`.

## Architecture Decisions

| Decision | Choice | Alternatives | Rationale |
|---|---|---|---|
| Transpiler | ts-jest | SWC / tsx | TS 6 is new — ts-jest has stable ESM transform support; SWC lags behind major TS releases |
| Test DB | File (`prisma/test.db`) | `:memory:` | Inspectable on failure, uses same `PrismaLibSql` adapter as production |
| prisma.ts refactor | Use `env.DATABASE_URL` | Keep hardcoded path | Only prod change needed; `env.ts` already validates `DATABASE_URL` via Zod |
| Test file layout | `src/__tests__/{integration,unit,utils}/` | Separate `tests/` dir | Co-located with source, simpler Jest `roots` config, keeps imports relative |
| DB lifecycle | `globalSetup` → create + migrate; `bootstrapTest()` → truncate | Per-test migrations | Truncate is O(n) vs migrate O(schema); ~100× faster per test file |
| Auth in tests | Real JWT via `signJWT()` with known secret | Mock middleware | Tests real auth flow; `.env.test` provides a dedicated `JWT_SECRET` |
| Env loading | `dotenv.config({ path: '.env.test' })` in `jest.config.ts` + `globalSetup.ts` | Manual env setup | Both processes (config eval + globalSetup) need `DATABASE_URL` set |

## Data Flow

```
npm test
  └─ Jest loads jest.config.ts (dotenv loads .env.test)
      └─ globalSetup.ts
          ├─ delete prisma/test.db           (clean slate)
          └─ prisma migrate deploy           (reads DATABASE_URL)
      └─ Per test file:
          bootstrapTest()
          ├─ DELETE FROM each table          (truncate all rows)
          ├─ import app                      (singleton prisma via src/config/prisma.ts)
          └─ return { app, prisma }
          └─ Seed via factories
          └─ request(app).get('/api/...')
          └─ assert response
```

## File Changes

| File | Action | Description |
|---|---|---|
| `src/config/prisma.ts` | Modify | Replace hardcoded adapter URL with `env.DATABASE_URL`; remove unused `path` import |
| `package.json` | Modify | Add devDependencies (`jest`, `ts-jest`, `@types/jest`, `supertest`, `@types/supertest`) + scripts (`test`, `test:watch`, `test:coverage`) |
| `jest.config.ts` | Create | ESM-aware config: `preset: 'ts-jest/presets/default-esm'`, `moduleNameMapper` for `.js`→`.ts`, `globalSetup`, `--runInBand` |
| `.env.test` | Create | `DATABASE_URL="file:./prisma/test.db"`, `NODE_ENV=test`, `JWT_SECRET`, `BCRYPT_SALT_ROUNDS=4` |
| `src/__tests__/utils/globalSetup.ts` | Create | Delete old test.db, run `prisma migrate deploy` with test DATABASE_URL |
| `src/__tests__/utils/setup.ts` | Create | `bootstrapTest()`: truncate all tables, return `{ app, prisma }` |
| `src/__tests__/utils/factories.ts` | Create | `buildProduct()`, `buildUser()`, `buildOrder()` with sensible defaults + field overrides |
| `src/__tests__/integration/health.test.ts` | Create | `GET /health` → 200 |
| `src/__tests__/integration/auth.test.ts` | Create | Register (201, 409), Login (200, 401) |
| `src/__tests__/integration/products.test.ts` | Create | CRUD (201/200/204, 403, 400, 404) |
| `src/__tests__/integration/orders.test.ts` | Create | Create + status update (201/200, 400) |
| `src/__tests__/integration/reports.test.ts` | Create | Low-stock filter (200, 400) |
| `src/__tests__/unit/services/auth.service.test.ts` | Create | Mock prisma; test register + login logic |
| `src/__tests__/unit/services/product.service.test.ts` | Create | Mock prisma; test create + findById |
| `src/__tests__/unit/services/order.service.test.ts` | Create | Mock prisma; test create + updateStatus |

## Testing Strategy

| Layer | What | How |
|---|---|---|
| Unit | auth, product, order service functions | `jest.mock("@prisma/client")`; test happy path + error cases per spec table |
| Integration | All endpoints: health, auth, products, orders, reports | Supertest + real Express `app` + real test DB → `bootstrapTest()` per file |
| E2E | Out of scope | Per proposal |

## Migration / Rollout

No data migration required.

1. `npm install --save-dev jest@^29.7.0 ts-jest@^29.3.0 @types/jest@^29.5.0 supertest@^7.1.0 @types/supertest@^6.0.0`
2. Refactor `src/config/prisma.ts` (one-line URL change)
3. Create `jest.config.ts`, `.env.test`, all utils + test files
4. Verify `npm test` passes

**Rollback**: revert `prisma.ts`, delete `src/__tests__/`, delete config files, revert `package.json` scripts + deps.

## Open Questions

- None — all decisions covered in proposal and spec.
