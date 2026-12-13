# Performance comparison report — 2026-12-13

## Measured results

| Workload | Environment | Requests / run | Concurrency | Client average | Client P95 | Throughput | Errors |
|---|---|---:|---:|---:|---:|---:|---:|
| Baseline single read | User-supplied, deployment unverified | 10 | 1 | 179.10 ms | unavailable | 5.58/s | 0% |
| Baseline `read_1000` with 100 fixtures | User-supplied, deployment unverified | 100 | 5 | 254.40 ms | unavailable | 19.45/s | 0% |
| Baseline single read | User-supplied, deployment unverified | 100 | 100 | 1,110.02 ms | 1,266.05 ms | 74.52/s | 0% |
| Ping, local production build, repeats 1/2/3 | Node CLI on loopback | 20 each | 5 | 19.91 / 11.36 / 9.31 ms | 30.64 / 14.62 / 13.63 ms | 229.00 / 399.62 / 480.37/s | 0% |
| Minimal Supabase, local production build, repeats 1/2/3 | Node CLI on loopback | 20 each | 5 | 301.95 / 213.16 / 215.57 ms | 625.70 / 234.16 / 234.44 ms | 15.38 / 21.93 / 21.54/s | 0% |

Local ping and Supabase runs used the same CLI, host, request count, concurrency, warm-ups, and authentication mode. They used different endpoint payloads by design. The Supabase probe SDK averages were 289.06 / 205.19 / 206.32 ms. Ping contains no database call. The difference is a combined upstream path and **cannot** be assigned solely to network, PostgREST, pool waits, or PostgreSQL.

## Before versus after optimization

**Matched before/after measurements: unavailable.** The supplied baseline was a browser benchmark in an unverified deployed environment. The new measurements are a local Node CLI test with a different endpoint and date. Percentage latency improvement and throughput improvement are therefore **not calculable**. Test B is also invalid as a 1,000-row read comparison because it had only 100 fixtures; the new API rejects such runs.

**Maximum sustainable throughput at latency and error targets: unmeasured.** The local runs were short bursts of 20 requests. They cannot establish sustained throughput, concurrency-100 limits, Nano compute saturation, or the stated performance targets. No cost or plan upgrade is justified.

## Required matched retest

The user selected **local-only load testing**. The following production sequence is a future protocol, not an authorized run.

1. Confirm the Supabase project is dedicated to testing, its region and compute tier. A protected health response from the supplied Vercel deployment showed function region `bom1` for one request; confirm it remains stable during a later workload. Set `SUPABASE_REGION` only to the verified project region.
2. Capture SQL snapshot with `DATABASE_AUDIT.sql` and Vercel/Supabase CPU, memory, connection, and invocation metrics.
3. Against the same deployed build, run ping and minimal Supabase probes at concurrency 1, 5, 10, 25, 50, and 100, with at least 1,000 requests and three repeats where safe. Use identical client location and warm-ups. Run short burst and sustained modes separately.
4. Seed at least 1,000 rows for `read_1000`; retain fixed fixture count, selected columns, auth mode, response payload, and region for each comparison. Record failures and timeouts.
5. Run the same workload from browser and CLI, then compare server timing and client timing. Calculate percentages only across matched before/after samples, using `(before - after) / before × 100` for latency and `(after - before) / before × 100` for throughput.
6. Define sustainable throughput as the highest fixed request rate with P95 client latency below the agreed limit, error rate below 0.1%, and zero unexpected timeouts for a specified duration, for example 10 minutes. No such rate has yet been observed.

## Remaining limits and opportunities

Database CPU/memory, connection pool use, PostgREST processing, SQL execution in Mumbai, Vercel scaling, and region placement are unverified. Direct pooler or RPC comparisons should be separate experiments only after these measurements show a specific bottleneck. Index or query changes should follow `EXPLAIN (ANALYZE, BUFFERS)` and before/after statistics, with RLS and grants intact.
