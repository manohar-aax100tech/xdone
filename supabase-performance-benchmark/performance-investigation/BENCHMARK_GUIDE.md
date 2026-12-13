# Benchmark guide

## Run design

Select an operation, dataset size, request count, concurrency, timeout, and warm-up count. Warm-ups are excluded from statistics. The browser and CLI use a bounded worker pool. Each run seeds rows with a unique UUID; update and delete fixtures exist before measurement. Cleanup deletes only matching tagged rows. Record the run UUID if cleanup fails, then use `npm run benchmark:cleanup -- --run-id UUID`.

Examples:

```sh
npm run benchmark:read -- --operation read_100 --requests 100 --dataset 1000 --concurrency 5
npm run benchmark:write -- --operation bulk_100 --requests 100 --dataset 1000 --concurrency 5
npm run benchmark:concurrent -- --requests 500 --concurrency 25 --confirm-heavy
npm run benchmark:seed -- --dataset 10000
npm run benchmark:cleanup -- --run-id UUID
```

The CLI targets the local server without a token. Use `--base-url http://localhost:3000`, `--timeout 15000`, and `--warmups 3` to override defaults. `--json results.json` saves summaries. Heavy runs require `--confirm-heavy`. One million records additionally require `--confirm-million` and `BENCHMARK_ALLOW_LARGE=true`. Run large tests through the CLI; a browser tab is less reliable for lengthy sessions.

## Timing interpretation

- **Supabase**: time around an SDK call, including HTTP transport and Supabase API overhead.
- **Backend**: handler time minus measured SDK time, approximately validation, serialization, and other work.
- **Handler**: time from handler entry to response creation.
- **Client**: browser or CLI fetch through body download and JSON parse.
- **PostgreSQL**: `null` in API output. Measure with SQL diagnostics separately; do not present SDK time as SQL execution time.

Use at least 100 successful samples for percentile comparisons. P99 with 10 samples is not meaningful. Compare the same operation, dataset, concurrency, warm-ups, region, and network path. Report error and timeout counts alongside latency; failures are excluded from successful latency distributions.

## SQL diagnostics

Run these manually in the dedicated test project's SQL editor. Replace the example UUID with an existing **benchmark run ID**. `EXPLAIN (ANALYZE, BUFFERS)` executes its statement, so use it only with these read-only SELECTs. Do not run diagnostic write statements on existing data.

```sql
explain (analyze, buffers) select id, title from public.todos where id = '00000000-0000-0000-0000-000000000000';
explain (analyze, buffers) select id, title from public.todos where benchmark_run_id = '00000000-0000-0000-0000-000000000000' order by created_at desc limit 100;
explain (analyze, buffers) select id, title from public.todos where benchmark_run_id is null and is_completed = false and priority = 'high' order by created_at desc limit 100;
explain (analyze, buffers) select id, title from public.todos where title ilike '%Benchmark%' limit 100;
explain (analyze, buffers) select id, title from public.todos where description ilike '%Benchmark%' limit 100;
explain (analyze, buffers) select id, title from public.todos where benchmark_run_id is null order by created_at desc, id desc offset 10000 limit 100;
explain (analyze, buffers) select id, title from public.todos where benchmark_run_id is null and (created_at,id) < ('2025-01-01T00:00:00Z'::timestamptz,'00000000-0000-0000-0000-000000000000'::uuid) order by created_at desc,id desc limit 100;
explain (analyze, buffers) select id,title from public.todos where benchmark_run_id is null limit 100;
explain (analyze, buffers) select * from public.todos where benchmark_run_id is null limit 100;
select pg_size_pretty(pg_relation_size('public.todos')) as table_size, pg_size_pretty(pg_indexes_size('public.todos')) as indexes_size;
select indexrelname,idx_scan,idx_tup_read from pg_stat_user_indexes where relname='todos';
select seq_scan,seq_tup_read,idx_scan,idx_tup_fetch from pg_stat_user_tables where relname='todos';
```

Compare query plans, actual execution time, buffer hits, sequential scans, and index scans. The title trigram index is an indexed substring path; description has no search index and serves as a non-indexed comparison. Compare requested columns with `SELECT *`. Offset and cursor examples use different positions and need matching real cursor values for a fair test. Individual versus bulk inserts should be compared through API benchmark operations, since `EXPLAIN ANALYZE` on writes executes writes. Connection overhead can be estimated by comparing a fresh CLI process and a warm process, but that includes HTTP connection setup; use database connection diagnostics for exact database connection cost.

If `pg_stat_statements` is available and enabled by the project, inspect it with `select query,calls,mean_exec_time,total_exec_time from pg_stat_statements order by total_exec_time desc limit 20;`. Availability and permissions vary by project. Do not reset shared statistics during a test.

## Local versus Vercel

Keep the same dedicated Supabase project and dataset. Run locally, then enable protected Vercel mode as described in the README. For a remote CLI run, use an HTTPS `--base-url`, set `BENCHMARK_PUBLIC_ENABLED=true`, `BENCHMARK_ACCESS_USER`, and `BENCHMARK_ACCESS_PASSWORD` in the CLI environment, and use `--confirm-heavy` for large tests. Run the same workload from a fixed client location against each deployment. Record browser/CLI region, Next.js server region, Supabase region, concurrency, and cold versus warm state. Greater distance between server and database increases SDK round-trip latency; greater distance between client and server increases client response time. Avoid comparing results across different regions as if they measure only code changes. Save JSON/CSV results before and after an optimization; do not automatically alter indexes during a run.
