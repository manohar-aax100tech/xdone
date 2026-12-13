# Performance audit — 2026-12-13

## Scope and provenance

The codebase has one `public.todos` table in the checked-in migrations, a protected Next.js API, browser dashboard, and Node CLI. The supplied Vercel/browser measurements are preserved in `BENCHMARK_RESULTS_BEFORE.json`. The production build was run locally and measured with the new CLI; the results are in `BENCHMARK_RESULTS_AFTER.json`. These are **different environments and workloads**, so no code-improvement percentage can be calculated from them.

The local `.env` contains a Supabase URL, service-role key, and test-project reference, and a minimal query succeeded. This verifies the configured endpoint and key can query `todos`; it does **not** verify the database region, compute tier, or deployed schema. The supplied Vercel URL is `https://supabase-performance-benchmark.vercel.app/`. A read-only unauthenticated HEAD request to `/api/health` returned 401 with `X-Vercel-Id: bom1::bom1::…` on 2026-12-13, confirming a Mumbai function region for that request. The new `/api/diagnostics/ping` returned 404 because these local changes are not deployed. The database region and authorized project metrics remain unavailable. `SUPABASE_REGION` is only an operator-provided label. Vercel documents that `x-vercel-id` includes the function execution region: https://vercel.com/docs/headers/request-headers . Supabase project region is selected at project creation: https://supabase.com/legal/privacy-resources/data-residency-and-transfers-faq .

## Request lifecycle evidence

| Stage | Evidence | Status |
|---|---|
| Browser scheduling, connection limits | Browser and CLI results were not collected on the same deployed target. Browser Resource Timing is now captured when observable. | Unverified |
| Client → local Next.js | Local ping, 20 requests at concurrency 5, three runs: 19.91, 11.36, 9.31 ms average client duration. | Confirmed for local path only |
| Next.js auth and setup | New `Server-Timing` separates auth, client initialization, handler, SDK, and serialization. Supabase client initialization averaged 0.20–0.25 ms in local concurrency-5 runs. | Confirmed locally |
| Next.js → Supabase REST | Minimal Supabase request averaged 289.06, 205.19, 206.32 ms in three local concurrency-5 runs. This includes SDK, network, gateway, PostgREST, and PostgreSQL. | Confirmed locally as a combined stage |
| PostgreSQL execution | Historical Tokyo sample was 0.049 ms. No Mumbai `EXPLAIN ANALYZE` result exists. | Unverified in Mumbai |
| Connection pool, CPU, memory, waits | No authorized Supabase metrics or SQL catalog snapshot was available. | Unverified |
| Vercel cold starts and scaling | The existing protected health route ran in `bom1` for one unauthenticated probe. No invocation or scaling metrics were available. First invocation per module instance is exposed in the local changes, but it is only a proxy indicator. | Region confirmed for one request; scaling unverified |

The local ping versus Supabase gap demonstrates that the **combined Supabase request path** dominates these small local probes. It does not isolate network latency, PostgREST, pool waits, or SQL execution. No DNS, TCP, or TLS phase timings were available from Node `fetch`.

## Code and schema audit

- API handlers call `measure` once for each ordinary database operation. The list endpoint uses an exact count with pagination; this may cost more on large datasets, but the UI expects the count and no plan has justified removing it.
- Every request creates a Supabase client with its own abort signal. Measured local initialization was well below 1 ms on average. Module-level reuse was not applied because the current per-request cancellation behavior would be lost or require a more invasive design.
- The benchmark read path returned up to 1,000 rows without verifying that 1,000 existed. This is now a 409 error if fewer rows are returned; browser and CLI also reject undersized fixtures.
- The browser previously copied the entire result array into React state after every sample. It now batches display updates at approximately 100 ms intervals, reducing UI work during large runs. No isolated before/after browser measurement exists.
- The checked-in schema has a UUID primary key, four secondary indexes, one update timestamp trigger, RLS enabled, no policies, and explicit `service_role` table grants. The service-role credential bypasses RLS. Deployed schema and privileges must be checked with `DATABASE_AUDIT.sql`.
- No extra direct PostgreSQL pool or RPC was added. The REST path already uses PostgREST; a pooler experiment needs separate credentials, a scoped role, and measured connection counts before considering a change.

## Instrumentation semantics

`Server-Timing` has `auth`, `client_init`, `supabase`, `handler`, and `serialize`. `supabase` is the duration of the SDK call. `postgresMs` remains null. `handler` stops before final JSON serialization; `serialize` is measured separately in the header. The JSON envelope has a unique request ID, region labels if configured, instance ID, first-invocation flag, query count, returned record count, status, and null retry count. `X-Response-Bytes` gives the UTF-8 body size. A null retry count means unobserved, not zero. The handler-minus-SDK residual contains auth, initialization, parsing, JavaScript, and scheduling; it must not be called network time.

## Verification

- `npm run typecheck`: passed.
- `npm run lint`: passed after removing an unused variable.
- `npm run build`: passed in an approved unsandboxed run; sandbox build failed to spawn a worker with `EPERM`.
- `npm test`: blocked by Windows Application Control while loading `rollup.win32-x64-msvc.node` (not a test assertion failure).
- Local production CLI smoke and three small repeated ping/Supabase comparisons: passed with no HTTP failures or timeouts.

No expensive concurrency-100/500, 1,000,000-row, write, sustained, or production load test was run. The user chose local-only load testing. Confirm that the destination is a dedicated test project before any future heavy tests.
