# Tasks: Documentation Audit (docs-audit)

## Review Workload Forecast

| Field | Value |
|-------|-------|
| Estimated changed lines | ~250-290 |
| 400-line budget risk | Low |
| Chained PRs recommended | No |
| Suggested split | Single PR |
| Delivery strategy | single-pr |

```
Decision needed before apply: No
Chained PRs recommended: No
Chain strategy: size-exception
400-line budget risk: Low
```

### Suggested Work Units

| Unit | Goal | Likely PR | Notes |
|------|------|-----------|-------|
| 1 | All doc updates + config bump | PR 1 (single) | 5 files, pure docs, no code. |

## Phase 1: Config Bump

- [x] 1.1 **Bump `openspec/config.yaml` context block** — Express 4→5, Prisma 6→7, Zod 3→4, TypeScript 5.7→6.x, Testing: "Jest + Supertest"

## Phase 2: Documentation File Updates

- [x] 2.1 **Update `docs/DATABASE.md`** — Prisma header 5→7, remove `url = env(...)` from datasource snippet, replace scripts with 12 actual scripts (`tsx` not `ts-node`), fix seed to `tsx prisma/seed.ts`, rewrite low-stock query to use actual service approach, update Prisma imports with `@prisma/adapter-libsql`
- [x] 2.2 **Update `docs/ARCHITECTURE.md`** — Fix directory tree (remove `constants.ts`, individual type files, `tests/`; add `src/__tests__/`, `prisma/prisma.config.ts`), replace npm scripts with 12 actual scripts, update Prisma snippet to show `@prisma/adapter-libsql`, add `source` parameter docs to validate middleware (section 7.4)
- [x] 2.3 **Update `docs/API_REFERENCE.md`** — Add 4 new endpoint sections (`GET /api`, `GET /api/products/:id`, `GET /api/orders`, `GET /health`), add `search` query param to products list, add `status` query param to orders list, update TOC

- [x] 2.4 **Update `README.md`** — Fix badges (remove Node.js, bump TS 5→6, Express 4→5, Prisma 5→7), update stack table (Express 5, TS 6, Prisma 7, Zod 4, tsx, +Testing row), fix directory tree (remove `tests/`, add `src/__tests__/`, remove dead type files/config entries, add `prisma.config.ts`), add 3 missing endpoints, fix curl ref (`tests/api.http` → removed), add test scripts to scripts table

## Phase 3: Verification

- [x] 3.1 **Run verification checklist** — `npm test` passes, `tree /F` matches docs, all version strings match `package.json`, all endpoints documented, no stale refs (`ts-node`, `tests/`, `constants.ts`, `tests/api.http`)

## Implementation Order

1. `openspec/config.yaml` (no cross-refs)
2. `docs/DATABASE.md` (self-contained)
3. `docs/ARCHITECTURE.md` (self-contained)
4. `docs/API_REFERENCE.md` (self-contained)
5. `README.md` (depends on verifying other doc state)
6. Verification pass (ensure checklist passes)
