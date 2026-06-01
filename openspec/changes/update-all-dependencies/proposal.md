# Proposal: Update All Dependencies

## Intent

Bring all npm packages to latest stable versions — unblock future work, close known CVEs (jsonwebtoken, bcryptjs), fix a critical Windows bug in nodemon, and eliminate Prisma 6 → 7 migration risk by doing it now while the codebase is small (~1.2K LOC). This is pure maintenance with no feature change.

## Scope

### In Scope
- All 12 packages in `dependencies` + `devDependencies` bumped to latest
- TypeScript 5.7 → 6.0: tsconfig overrides for new defaults
- Prisma 6.19 → 7.6: migrate URL from `schema.prisma` to `prisma.config.ts`
- Express 4.21 → 5.2: update `@types/express` and path-to-regexp v8 compat
- Zod 3.24 → 4.0.1: migrate `message`→`error`, fix `refine`/`superRefine` calls
- dotenv 16.4 → 17.4: add `{ quiet: true }` to suppress warnings

### Out of Scope
- Adding or removing packages (no feature changes)
- Lockfile format migration (bun.lock stays; npm not introduced)
- Node.js major version upgrade (stays on Node 24)
- Adding test infrastructure

## Capabilities

### New Capabilities
None — pure dependency maintenance, no new behavior.

### Modified Capabilities
None — no spec-level behavior changes. All APIs keep the same contracts.

## Approach

Ordered execution to minimize breakage windows:

1. **TypeScript config** — bump TypeScript first. Add `noImplicitOverride: true`, verify `strict: true` covers new defaults, adjust `moduleResolution` if needed. This is the foundation everything else builds on.
2. **Safe patches** — bcryptjs, cors, jsonwebtoken, morgan, nodemon, tsx. `npm install` each, verify build passes.
3. **Express 5** — bump express + `@types/express`, update path-to-regexp usage if any. Server should start without changes.
4. **Prisma 7** — create `prisma.config.ts` with `defineConfig()`, remove `datasource db.url` from `schema.prisma`, run `npx prisma generate`, verify queries.
5. **Zod 4** — rename `message`→`error` in all schemas, adjust `refine`/`superRefine` calls per v4 API, verify validation behavior.
6. **dotenv** — add `{ quiet: true }`, verify startup.

Each step commits separately for clean rollback points.

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `package.json` | Modified | All version bumps |
| `tsconfig.json` | Modified | TS 6 overrides |
| `prisma/schema.prisma` | Modified | Remove `datasource db.url` |
| `prisma/prisma.config.ts` | New | Prisma 7 config |
| `src/**/*.ts` | Modified (Zod) | `message`→`error`, `refine`/`superRefine` fixes |
| `src/**/*.ts` | Modified (dotenv) | `{ quiet: true }` param |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| Express 5 path-to-regexp v8 breaks routes | Low | Routes are simple (`/api/v1/...`), no complex patterns. Verify all endpoints with manual HTTP tests. |
| Prisma 7 `defineConfig` migration wrong | Low | Well-documented migration. Run `prisma generate` and smoke-test one query. |
| Zod 4 `message`→`error` missed in a schema | Med | grep for all `.message(` calls in Zod code. Build + manual validation catches it. |
| TypeScript 6 new errors surface | Low | `strict: true` already set. Fix on case-by-case basis (max 2-3 files). |
| dotenv `quiet: true` missed (noisy startup) | Low | Single line change, easy to catch in review. |

## Rollback Plan

Each dependency group is committed separately. Rollback via `git revert <commit-hash>` per group, or `git reset --hard HEAD~N` to undo entire change if partial revert causes version conflicts. Run `npm install` after revert to restore lockfile.

## Dependencies

- `npm install` works without network issues (CI might need `--prefer-offline`)

## Success Criteria

- [ ] `npm run build` passes with zero errors
- [ ] All 5 API endpoints respond correctly (auth, CRUD, search)
- [ ] Prisma generates without warnings
- [ ] No new TS strict errors introduced
