# Tasks: Testing Setup

## Review Workload Forecast

| Field | Value |
|-------|-------|
| Estimated changed lines | 800–1100 |
| 400-line budget risk | High |
| Chained PRs recommended | Yes |
| Suggested split | PR 1: Foundation → PR 2: Utilities + Integration → PR 3: Unit Tests + Scripts |
| Delivery strategy | ask-always |
| Chain strategy | pending |

Decision needed before apply: Yes
Chained PRs recommended: Yes
Chain strategy: pending
400-line budget risk: High

### Suggested Work Units

| Unit | Goal | Likely PR | Notes |
|------|------|-----------|-------|
| 1 | Foundation — deps, prisma.ts refactor, jest.config, .env.test, globalSetup | PR 1 | Base infrastructure, no test logic yet |
| 2 | Test utilities + Integration tests — setup.ts, factories.ts, health/auth/products/orders/reports | PR 2 | Depends on PR 1; bulk of integration coverage |
| 3 | Unit tests + Scripts — 3 service unit tests + package.json scripts + verify | PR 3 | Depends on PR 1 (utils); independent from PR 2 |

## Phase 1: Foundation

- [ ] 1.1 Install deps: `jest@^29.7.0 ts-jest@^29.3.0 @types/jest@^29.5.0 supertest@^7.1.0 @types/supertest@^6.0.0` ***(waiting — orchestrator to run install command)***
- [x] 1.2 Modify `src/config/prisma.ts` — read `DATABASE_URL` from env; remove unused `path` import
- [x] 1.3 Create `jest.config.ts` — ESM preset, `moduleNameMapper` (`.js`→`.ts`), `globalSetup`, test match patterns
- [x] 1.4 Create `.env.test` — `DATABASE_URL`, `JWT_SECRET`, `BCRYPT_SALT_ROUNDS=4`, `NODE_ENV=test`
- [x] 1.5 Create `src/__tests__/utils/globalSetup.ts` — delete old test.db, run `prisma migrate deploy`

## Phase 2: Test Utilities

- [x] 2.1 Create `src/__tests__/utils/setup.ts` — `bootstrapTest()`: truncate all tables, return `{ app, prisma }`
- [x] 2.2 Create `src/__tests__/utils/factories.ts` — `buildProduct()`, `buildUser()`, `buildOrder()` with sensible defaults + field overrides

## Phase 3: Integration Tests

- [x] 3.1 Create `src/__tests__/integration/health.test.ts` — `GET /health` → 200 `{ status: "ok" }`
- [x] 3.2 Create `src/__tests__/integration/auth.test.ts` — register 201/409, login 200/401
- [x] 3.3 Create `src/__tests__/integration/products.test.ts` — CRUD: 201/200/204 + 403/400/404 per spec table
- [x] 3.4 Create `src/__tests__/integration/orders.test.ts` — create + status transitions: 201/200 + 400
- [x] 3.5 Create `src/__tests__/integration/reports.test.ts` — low-stock filter: 200 + 400

## Phase 4: Unit Tests

- [x] 4.1 Create `src/__tests__/unit/services/auth.service.test.ts` — mock prisma; register (success/duplicate), login (success/wrong-password)
- [x] 4.2 Create `src/__tests__/unit/services/product.service.test.ts` — mock prisma; create (success/duplicate), findById (found/not-found)
- [x] 4.3 Create `src/__tests__/unit/services/order.service.test.ts` — mock prisma; create (sufficient/insufficient stock), updateStatus (valid/invalid transition)

## Phase 5: Scripts & Verify

- [ ] 5.1 Update `package.json` — add `test`, `test:watch`, `test:coverage` scripts + devDependencies entries
- [ ] 5.2 Run `npm test` and verify all tests pass
