# Proposal: Testing Setup

## Intent

StockFlow API has zero automated tests — only manual HTTP collections. This introduces regressions with every change, blocks refactoring, and makes onboarding dangerous. We need testing infrastructure and coverage for all endpoints to ship with confidence.

## Scope

### In Scope
- Testing infrastructure (Jest + ts-jest + Supertest)
- Refactor `prisma.ts` to read `DATABASE_URL` from env (test DB isolation)
- `jest.config.ts`, `.env.test`, test utilities (setup, factories, globalSetup)
- Integration tests: health, auth, products, orders, reports
- Unit tests: auth, product, order service layer
- Test scripts in `package.json`

### Out of Scope
- CI/CD pipeline integration (separate change)
- E2E or load/performance tests
- Coverage thresholds or enforcement rules
- Contract testing or API spec validation

## Capabilities

### New Capabilities
- `testing`: automated testing infrastructure and test suites for the StockFlow API

### Modified Capabilities
- None

## Approach

Use **Jest + ts-jest** with ESM support (`moduleNameMapper` for `.js` → `.ts` resolution). Refactor `prisma.ts` to use `process.env.DATABASE_URL` with fallback to current hardcoded path. Create `.env.test` pointing to `prisma/test.db`. Run tests with `--runInBand` to avoid SQLite contention.

Integration tests use Supertest against the real Express app with a fresh test DB. Each test file bootstraps `app` + `prisma` from the setup utility. Unit tests mock the Prisma client via `jest.mock` to isolate service logic.

Test files live in `src/__tests__/integration/` and `src/__tests__/unit/services/`.

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `src/config/prisma.ts` | Modified | Read `DATABASE_URL` from env, fallback to hardcoded path |
| `package.json` | Modified | Add `test`, `test:watch`, `test:coverage` scripts |
| `jest.config.ts` | New | ESM-aware Jest configuration |
| `.env.test` | New | Test DB path + test JWT secret |
| `src/__tests__/utils/setup.ts` | New | App + Prisma bootstrap for tests |
| `src/__tests__/utils/factories.ts` | New | Test data factories |
| `src/__tests__/utils/globalSetup.ts` | New | Pre-test DB setup / migration |
| `src/__tests__/integration/*.test.ts` | New | 5 integration test files |
| `src/__tests__/unit/services/*.test.ts` | New | 3 unit test files |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| Jest + ESM NodeNext incompatibility | Med | `moduleNameMapper` + `extensionsToTreatAsEsm` |
| Express 5 error handling in Supertest | Med | Verify errors propagate via `catchAsync` already in place |
| Prisma + libSQL adapter in test env | Med | `.env.test` with dedicated `test.db`, run migrations before suite |
| TS 6 compatibility with ts-jest | Low | Pin `ts-jest@^29.3.0`, verify after install |
| Parallel tests corrupting SQLite | Low | `--runInBand` in test script |

## Rollback Plan

1. Revert `src/config/prisma.ts` to hardcoded path
2. Delete `src/__tests__/` directory
3. Delete `jest.config.ts`, `.env.test`
4. Revert `package.json` scripts
5. Revert `package-lock.json` dependency additions

## Dependencies

- `jest@^29.7.0`, `ts-jest@^29.3.0`, `@types/jest@^29.5.0`
- `supertest@^7.1.0`, `@types/supertest@^6.0.0`

## Success Criteria

- [ ] `npm test` runs all tests and passes
- [ ] `prisma.ts` reads `DATABASE_URL` from `process.env`
- [ ] Integration tests hit real Express endpoints via Supertest
- [ ] Unit tests isolate service layer without DB
- [ ] All existing endpoints covered (health, auth, products, orders, reports)
