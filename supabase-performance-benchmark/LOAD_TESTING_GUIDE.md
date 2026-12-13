# Load testing guide

Use only a dedicated test Supabase project. The API holds a service-role credential, and benchmark writes mutate tagged fixture rows. Confirm the configured URL and project reference before writes. Heavy tests require `--confirm-heavy`; 1,000,000 rows additionally require `--confirm-million` plus `BENCHMARK_ALLOW_LARGE=true`; concurrency 500 requires `--confirm-500`.

## Local production run

```sh
npm run build
npm start
npm run benchmark:compare -- --api-url http://127.0.0.1:3000 --requests 100 --concurrency 5 --repeats 3 --warmups 3 --cooldown 1000 --json compare.json --csv compare.csv
npm run benchmark:read -- --operation read_100 --dataset 1000 --requests 100 --concurrency 5
npm run benchmark:write -- --operation insert_one --dataset 100 --requests 100 --concurrency 5
```

`--api-url` (or `--base-url`), `--requests`, `--concurrency`, `--dataset`, `--operation`, `--timeout` (ms), `--warmups`, `--repeats`, and `--cooldown` (ms) apply to the CLI. Supported read operations are `read_one`, `read_10`, `read_100`, `read_1000`, `filtered`, `sorted`, `search`, `count`. Supported writes are `insert_one`, `update_one`, `delete_one`, `bulk_10`, `bulk_100`, `bulk_1000`. Dataset choices are 100, 1,000, 10,000, 100,000, and 1,000,000. Request count is 1–10,000; concurrency is 1–500. `read_1000` requires at least 1,000 seeded rows. Actual response length is checked.

## Burst, sustained, ramp, and fixed rate

```sh
npm run benchmark:ping -- --requests 1000 --concurrency 25 --confirm-heavy
npm run benchmark:concurrency -- --operation read_one --requests 1000 --concurrency 100 --confirm-heavy
npm run benchmark:sustained -- --operation read_one --duration 60 --requests 10000 --concurrency 25 --confirm-heavy
npm run benchmark:sustained -- --operation read_one --duration 60 --requests 10000 --concurrency 25 --ramp --confirm-heavy
npm run benchmark:ping -- --duration 60 --requests 10000 --concurrency 25 --rate 50 --confirm-heavy
```

`--duration` is seconds and `--rate` is requested launches per second. A run stops when either duration or request count is reached. `--ramp` staggers worker starts across the duration; it requires `--duration`. The CLI reports configured concurrency and observed maximum in-flight requests separately. Press Ctrl+C to stop measured requests; fixture cleanup is attempted. A failed cleanup prints its run ID. Use `npm run benchmark:cleanup -- --run-id UUID` after inspecting the target.

The CLI does not silently retry. It includes failed and timed-out request durations in `allClient`, and reports successful durations separately. `schedule` measures elapsed time from a planned launch until `fetch` starts; in burst mode it includes worker-pool queueing, and in ramp mode it also includes intentional ramp spacing. TTFB is time until response headers, download is body read, and parse is `JSON.parse`. Node `fetch` does not expose DNS, TCP, or TLS phase timings here, so those are null. `supabase` is SDK call duration, not SQL time. A `cold` flag means first invocation observed for an instance; it does not prove platform cold start. Browser Resource Timing phases are used when the browser reports them. Compare browser and CLI only on the same API target, fixture count, payload, auth mode, concurrency, and client location.

## Database and cloud snapshots

Save `DATABASE_AUDIT.sql` output before and after each workload; use counter **deltas**, because `pg_stat_database` and `pg_stat_statements` are cumulative. Capture `EXPLAIN (ANALYZE, BUFFERS)` against real fixture IDs in the verified region. Record Supabase CPU, memory and connections, and Vercel function count, duration, region and errors. The protected runtime endpoint reports `VERCEL_REGION` if supplied by Vercel. Check the actual project setting in Supabase; a URL alone does not prove region. Vercel documents function regions and how to configure them: https://vercel.com/docs/functions/configuring-functions/region . Supabase documents REST as PostgREST over PostgreSQL: https://supabase.com/docs/guides/api .

Do not compare local development mode to a Vercel production deployment as a code-only optimization. Do not mix warm and cold requests or cached and uncached requests in one result. Capture each run as JSON/CSV and retain the raw response status and errors. Obtain explicit approval before live DDL, paid-plan changes, 1,000,000-row seeding, or expensive production load.
