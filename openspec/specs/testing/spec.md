# Testing Specification

## Purpose

Define the automated testing infrastructure and test suite requirements for the StockFlow API. Tests MUST validate endpoint behavior, service logic, and error handling under full database isolation.

## Requirements

### Requirement: Test Runner Infrastructure

The project MUST use Jest 29 + ts-jest with ESM support via `moduleNameMapper` (`.js` → `.ts`). Tests MUST execute with `--runInBand` to prevent SQLite concurrent-write corruption. npm scripts MUST include `test`, `test:watch`, and `test:coverage`.

#### Scenario: ESM imports resolve correctly

- GIVEN a source file imports a `.js` extension target
- WHEN Jest processes the import
- THEN `moduleNameMapper` resolves it to the corresponding `.ts` file

#### Scenario: Tests run in band

- GIVEN the test suite is configured
- WHEN `npm test` is invoked
- THEN Jest runs all `*.test.ts` files sequentially with `--runInBand`

### Requirement: Test Database Isolation

Prisma MUST read `DATABASE_URL` from `process.env` with a fallback to the default path. `.env.test` MUST point to `prisma/test.db`. A `globalSetup` module MUST create the DB and apply migrations before the suite. Each test file MUST start with all tables truncated.

#### Scenario: Dedicated test database

- GIVEN the test environment is loaded
- WHEN a test accesses Prisma
- THEN `DATABASE_URL` points to `prisma/test.db`
- AND the production database is not modified

#### Scenario: Clean state per test file

- GIVEN a test file has completed execution
- WHEN the next test file begins
- THEN all database tables are empty

### Requirement: Integration Test Coverage

Integration tests MUST use Supertest against the real Express app. Every API endpoint MUST have at least one happy-path and one error-scenario test.

| Endpoint | Happy Path | Error Scenarios |
|----------|-----------|-----------------|
| `GET /health` | 200 `{ status: "ok" }` | — |
| `POST /api/auth/register` | 201 with `accessToken` + `user` | 409 duplicate email |
| `POST /api/auth/login` | 200 with `accessToken` | 401 wrong password |
| `POST /api/products` | 201 created (ADMIN) | 403 OPERATOR, 400 invalid body |
| `GET /api/products` | 200 array of products | — |
| `GET /api/products/:id` | 200 single product | 404 not found |
| `PATCH /api/products/:id` | 200 updated (ADMIN) | 403 OPERATOR, 404 |
| `DELETE /api/products/:id` | 204 (ADMIN) | 403 OPERATOR, 404 |
| `POST /api/orders` | 201 with stock deduction | 400 insufficient stock |
| `PATCH /api/orders/:id/status` | 200 status changed | 400 invalid transition |
| `GET /api/reports/low-stock` | 200 filtered products | 400 invalid threshold |

### Requirement: Unit Test Coverage

Unit tests MUST mock Prisma via `jest.mock` to isolate service logic. Each service function MUST cover happy path, validation error, and not-found scenarios.

| Service | Scenario | Assertion |
|---------|----------|-----------|
| `authService.register` | Valid registration data | bcryptjs.hash called, user persisted |
| `authService.login` | Correct password | JWT token returned |
| `authService.login` | Wrong password | Auth error thrown |
| `productService.create` | Valid product data | Product created with generated SKU |
| `productService.create` | Duplicate SKU | Conflict error thrown |
| `productService.findById` | Existing product | Product returned |
| `productService.findById` | Missing product | Not-found error thrown |
| `orderService.create` | Sufficient stock | Stock deducted, order created |
| `orderService.create` | Insufficient stock | Insufficient stock error thrown |
| `orderService.updateStatus` | Valid transition | Status updated |
| `orderService.updateStatus` | Invalid transition | Invalid transition error thrown |

### Requirement: Test Utility Functions

A `bootstrapTest()` function MUST return `{ app, prisma }` with a clean database. Data factories MUST provide builders for Product, User, and Order with sensible defaults and field overrides. A `globalSetup` module MUST run before the suite to prepare the test database.

#### Scenario: Bootstrap returns clean app instance

- GIVEN the setup utility is imported
- WHEN `bootstrapTest()` is called
- THEN it returns an Express app and Prisma client
- AND all database tables are empty

#### Scenario: Factory produces valid defaults

- GIVEN a Product factory is imported
- WHEN `buildProduct({})` is called with no overrides
- THEN it returns an object with all required fields populated

#### Scenario: Factory respects field overrides

- GIVEN a Product factory is imported
- WHEN `buildProduct({ name: "Custom" })` is called
- THEN the returned object has `name` equal to `"Custom"`
- AND other fields fall back to defaults
