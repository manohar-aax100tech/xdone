# Supabase Performance Benchmark – To-Do List

A standalone local Next.js App Router application for measuring real Supabase REST requests. It has a task UI, CRUD API, benchmark dashboard, and Node.js CLI. Use a **dedicated test Supabase project**. The server uses a service-role credential, so do not expose this application publicly without adding authentication and authorization.

## Setup

1. Create a new Supabase project dedicated to testing. Do not use production credentials or data.
2. Apply both SQL files in `supabase/migrations` with the Supabase CLI, or run them once in timestamp order in the SQL editor. The migrations enable RLS, grant CRUD to `service_role`, and grant no task access to `anon` or `authenticated`. If you use the CLI migration workflow, avoid applying the same files manually first.
3. Copy `.env.example` to `.env.local`. Set `SUPABASE_URL`, `BENCHMARK_TEST_PROJECT_REF` (the exact project subdomain), and `SUPABASE_SECRET_KEY` (or the legacy `SUPABASE_SERVICE_ROLE_KEY`). The project ref check catches accidental URL mismatches. Never prefix secret values with `NEXT_PUBLIC_`.
4. Run `npm install`, then `npm run dev`. Open `http://localhost:3000` for tasks and `http://localhost:3000/benchmark` for measurements.
5. Run `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` before using a modified build.

For the CLI migration workflow, install the Supabase CLI as a dev dependency and run `npx supabase init`, `npx supabase login`, `npx supabase link YOUR_TEST_PROJECT_REF`, `npx supabase db push --remote --dry-run`, then `npx supabase db push --remote` from this folder. Inspect the target and migration list before confirming the push. Use `npx supabase migration list --remote` to verify the migration history. Do not run the SQL manually as well as pushing the migration.

The app accepts only loopback hosts and refuses Vercel requests. `npm run dev` and `npm start` bind to `127.0.0.1`. Browser and CLI requests to this local server do not need a token. The CLI loads `.env.local` from the project root. Run npm benchmark scripts from this folder.

## Project structure

- `src/app/api`: REST and benchmark routes.
- `src/app/page.tsx`: task UI.
- `src/app/benchmark/page.tsx`: dashboard and browser worker pool.
- `src/lib`: validation, Supabase server client, timing, and statistics.
- `scripts/benchmark.mjs`: independent CLI benchmark runner.
- `supabase/migrations`: database setup.

## Indexes

- Primary key B-tree: direct task and fixture lookup.
- `todos_user_created_idx`: newest and oldest task pagination, excluding tagged benchmark rows.
- `todos_status_priority_created_idx`: common status/priority filters ordered by creation time.
- `todos_benchmark_run_idx`: isolated run queries and targeted cleanup.
- `todos_title_trgm_idx`: substring title search with `ILIKE`.

Every index adds write cost. Compare indexed and unindexed diagnostics with the SQL in `BENCHMARK_GUIDE.md`; do not modify schema during a measured run.

## Security model

All database access occurs in Node.js API handlers. Browser code receives only JSON results, never the service-role key. Task API writes force `benchmark_run_id` to null; benchmark operations require a UUID run tag and cleanup matches that tag. Only use a dedicated test project. The tool is intentionally local-only by default. Before public deployment, replace the local gate with real user authentication, authorization, rate limiting, and a scoped database role; the service-role key bypasses RLS.

## Limitations

Supabase latency is SDK round-trip time, including network and Supabase API processing. PostgreSQL execution time is not returned by the normal REST endpoint; use the separate SQL diagnostics in the guide. The dashboard stores up to 20 run histories in browser local storage. Large datasets and 5,000-request runs should use the CLI. No sample measurements are bundled.
