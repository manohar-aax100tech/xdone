# Independent performance investigation package

This package is a source and evidence snapshot prepared on 2026-12-13. The root Markdown and JSON reports are copied from the project. Source files retain their project-relative paths under `src/`, `scripts/`, and `supabase/`.

## Included

- All nine requested audit reports, SQL scripts, and before/after JSON files.
- `supabase/migrations/`: the checked-in table, indexes, function, trigger, RLS setting, and grants.
- `src/app/api/`: all API route source, including diagnostic endpoints.
- `src/lib/`: Supabase client setup, validation, authorization, timing types and tests.
- `src/app/benchmark/page.tsx`, application source, `src/middleware.ts`, and `scripts/benchmark.mjs`.
- `package.json`, `next.config.ts`, TypeScript and ESLint configuration.
- `DIAGNOSTIC_PING_RESULTS.json`, derived only from recorded local benchmark JSON.
- `DATABASE_SCHEMA_STATUS.md`, `POSTGRES_DIAGNOSTICS_STATUS.md`, `VERCEL_CONFIGURATION.md`, `PROJECT_STRUCTURE.md`, and `SANITIZATION_REPORT.md` to identify verified and unavailable information and document export checks.

## Excluded

`node_modules`, `.next`, `.git`, `.env`, `.env.local`, all other environment files, and the source project's package lock file. No credentials were copied. The public deployment URL and loopback test URL are not credential-bearing connection strings.

The code snapshot contains configuration *variable names* such as `SUPABASE_SECRET_KEY`; their values are absent. Any live schema, cloud metrics, or production benchmark result not included here was unavailable and must be collected separately.
