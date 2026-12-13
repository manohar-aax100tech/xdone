# Bottleneck analysis

| Suspected bottleneck | Classification | Evidence and next discriminator |
|---|---|---|
| Supabase request path dominates light local requests | Confirmed locally | At concurrency 5, ping averages were 19.91/11.36/9.31 ms and minimal Supabase averages were 301.95/213.16/215.57 ms. The extra time is a combined path, not a single layer. |
| SDK client initialization | Confirmed small locally | 0.25/0.20/0.20 ms average for the Supabase probe. Reuse is unlikely to solve a 200+ ms path on this evidence. |
| Missing record validation in `read_1000` | Confirmed correctness defect | Baseline test B seeded 100 rows. API now returns 409 when a read requests more rows than exist. |
| Browser React state updates under load | Likely avoidable browser overhead | Original worker copied all results after every response. Updates are now batched; impact not separately measured. |
| Supabase Nano CPU or memory saturation | Unverified | Need project metrics during a controlled 1,000-request test and `pg_stat_database` snapshots. |
| PostgREST pool saturation or PostgreSQL connection exhaustion | Unverified | Need connection utilization, `pg_stat_activity`, wait events, and error rate during load. |
| Vercel function scaling or cold starts | Unverified | One protected health response showed `bom1` as its function region. Need authenticated instance IDs, cold flags, Vercel observability, and matching ping/Supabase runs for scaling analysis. |
| Long PostgreSQL query execution | Unverified in target region | The 0.049 ms figure came from Tokyo. Run `EXPLAIN (ANALYZE, BUFFERS)` against real Mumbai fixtures. |
| Network distance, DNS, TCP, TLS | Unverified | Same-region configuration is an expectation only. Capture region settings and network phase timings with an appropriate client trace. |
| Hidden retries | Unverified | `retryCount` is null. Examine SDK/transport traces if errors occur; no retry logic was added by the CLI. |

The supplied concurrency-100 baseline had 422.28 ms mean SDK duration and 1,110.02 ms mean browser duration. Their difference includes browser queueing, client network, response transfer, parsing, and measurement alignment. It is **not** a network-only measurement. Without a matching ping workload and host telemetry, the high-concurrency cause cannot be isolated.
