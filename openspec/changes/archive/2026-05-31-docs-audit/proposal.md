# Proposal: Documentation Audit Fix

## Intent

All 4 documentation files (`README.md`, `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/API_REFERENCE.md`) plus `openspec/config.yaml` reference outdated dependency versions (Express 4, Prisma 5/6, TS 5, Zod 3), nonexistent file paths, and missing API endpoints. The project was upgraded via the `update-all-dependencies` change, endpoints were added, and test infrastructure (Jest + Supertest) was introduced — docs must match what exists today.

## Scope

### In Scope
- `README.md` — badges, stack table, directory tree, endpoint table, curl example ref
- `docs/ARCHITECTURE.md` — directory tree, npm scripts block, Prisma config snippet, validate middleware note
- `docs/DATABASE.md` — Prisma version header, schema snippet, scripts block, seed command, low-stock query section, Prisma import
- `docs/API_REFERENCE.md` — add GET /api, GET /api/products/:id, GET /api/orders + `?status=`, GET /health; update product query params with `?search=`, order status filter
- `openspec/config.yaml` — bump 4 version strings + testing status to "Jest + Supertest integration and unit tests"

### Out of Scope
- New documentation files
- Source code changes
- Doc structure refactoring (only content corrections)

## Capabilities

> Pure documentation maintenance — no spec-level behavior changes.

### New Capabilities
None

### Modified Capabilities
None

## Approach

1. **README.md** — Replace version strings in badges/table, rewrite directory tree to current fs, add missing endpoints (GET /api/products/:id, GET /api/orders, GET /health, GET /api), remove dead `tests/api.http` curl ref.
2. **docs/ARCHITECTURE.md** — Update directory tree, replace scripts table with actual scripts (`db:generate`, `db:migrate`, `db:seed` with `tsx`), update Prisma code snippet to show `@prisma/adapter-libsql`, add `prisma.config.ts` mention, document validate middleware `source` param.
3. **docs/DATABASE.md** — Bump header to Prisma 7, remove `url = env(...)` from datasource (moved to `prisma.config.ts`), update scripts table, fix seed to `tsx prisma/seed.ts`, rewrite low-stock query section to reference `reportService.getLowStock()`, update Prisma import to include adapter-libsql.
4. **docs/API_REFERENCE.md** — Add 4 new endpoint sections with request/response examples, extend products list params to include `search`, add `status` query param to orders list.
5. **openspec/config.yaml** — Update context block lines for Express 4→5, Prisma 6→7, Zod 3→4, TypeScript 5→6, testing status → Jest + Supertest.

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `README.md` | Modified | Versions, tree, endpoints, curl ref |
| `docs/ARCHITECTURE.md` | Modified | Tree, scripts, Prisma config snippet, middleware |
| `docs/DATABASE.md` | Modified | Prisma version, schema, scripts, seed, low-stock, imports |
| `docs/API_REFERENCE.md` | Modified | 4 new sections, param extensions |
| `openspec/config.yaml` | Modified | 4 version bumps + testing status |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| Missed version badge in README | Low | diff review against actual `package.json` |
| Directory tree vs filesystem mismatch | Low | one-time sync; `tree /F` output as source of truth |
| Dead curl ref missed in other files | Low | `grep` for `tests/api.http` across all docs |

## Rollback Plan

Single commit per doc, or one bulk commit. `git revert <hash>` — no code or data affected.

## Dependencies

- `update-all-dependencies` change already applied (confirmed: all versions current)

## Success Criteria

- [ ] Every version string in all 4 docs matches `package.json` dependencies
- [ ] All endpoints listed in `API_REFERENCE.md` exist in `src/routes/`
- [ ] Directory tree in `README.md` + `ARCHITECTURE.md` matches `tree /F` output
- [ ] `openspec/config.yaml` context block reflects actual project state
