# Tasks: Update All Dependencies

## Review Workload Forecast

| Field | Value |
|-------|-------|
| Estimated changed lines | ~38 lines (additions + deletions) |
| 400-line budget risk | Low |
| Chained PRs recommended | No |
| Suggested split | Single PR |
| Delivery strategy | single-pr |
| Chain strategy | size-exception |

Decision needed before apply: No
Chained PRs recommended: No
Chain strategy: size-exception
400-line budget risk: Low

### Suggested Work Units

| Unit | Goal | Likely PR | Notes |
|------|------|-----------|-------|
| 1 | All 5 migration steps | PR 1 → main | Sequential per design; ~38 lines total |

## Phase 1: Foundation — TypeScript 6

Depends on: nothing.

- [x] 1.1 Bump `typescript` to `^6.0.2` in `package.json`
- [x] 1.2 Add `"types": ["node"]` to `tsconfig.json` compilerOptions (TS 6 disables auto `@types/*` discovery)
- [x] 1.3 Verify: `bun run typecheck` passes

## Phase 2: Safe Patches

Depends on: Phase 1 (typecheck baseline).

- [x] 2.1 Bump `nodemon` to `^3.4.6`, `tsx` to `^4.19.3` in `package.json`
- [x] 2.2 Verify: `bun run typecheck` passes

## Phase 3: Core Frameworks

Depends on: Phase 2. Tasks 3.1–3.2 (Express) and 3.3–3.7 (Prisma) share no deps — may be interleaved.

- [x] 3.1 Bump `express` to `^5.2.0`, `@types/express` to `^5.0.0` in `package.json`
- [x] 3.2 Verify: `bun run typecheck` passes
- [x] 3.3 Remove `url = env("DATABASE_URL")` from `prisma/schema.prisma` datasource block
- [x] 3.4 Create `prisma/prisma.config.ts` with `defineConfig({ datasource: { url: env('DATABASE_URL') } })`
- [x] 3.5 Bump `@prisma/client` to `^7.6.0`, `prisma` to `^7.6.0` in `package.json`
- [x] 3.6 Run `bun run db:generate` — Client v7.8.0 generated successfully
- [x] 3.7 Verify: `bun run typecheck` passes

## Phase 4: Zod 4 — Validation Layer

Depends on: Phase 3 complete.

- [x] 4.1 Bump `zod` to `^4.0.1` in `package.json`
- [x] 4.2 Change `message` → `error` in `src/validators/product.schema.ts` refine() — line 63
- [x] 4.3 Change `message` → `error` in `src/validators/order.schema.ts` refine() — line 29
- [x] 4.4 Check `result.error.errors` in `src/middlewares/validate.middleware.ts` — Zod 4 removed `.errors` alias — changed to `result.error.issues` — line 20
- [x] 4.5 Verify: `bun run typecheck` passes

## Phase 5: dotenv 17 — Config Finalization

Depends on: Phase 4.

- [x] 5.1 Bump `dotenv` to `^17.4.2` in `package.json`
- [x] 5.2 Add `{ quiet: true }` to `dotenv.config()` call in `src/config/env.ts` — line 4
- [x] 5.3 Verify: `bun run typecheck` passes

## Phase 6: Full Integration Verification

Depends on: Phase 5.

- [x] 6.1 Run `bun run build` — full production compilation exits 0
- [ ] 6.2 Smoke-test all 5 API endpoints via `tests/api.http`
