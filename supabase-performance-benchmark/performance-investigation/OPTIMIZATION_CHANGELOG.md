# Optimization changelog

1. Added protected `/api/diagnostics/{ping,runtime,supabase,database,connections,health}` routes. Ping has zero database queries; the Supabase probe performs one minimal query. Catalog endpoints explicitly report unavailable metrics until an authorized SQL path exists.
2. Added request IDs, instance/cold indicators, query counts, actual record counts, region labels where configured, response bytes, and separate auth/client-init/SDK/serialization timings. PostgreSQL and retry timing remain null when unavailable.
3. Enforced exact fixture counts for `read_10`, `read_100`, and `read_1000` in the benchmark API. Added browser and CLI checks to avoid success on missing records.
4. Batched browser result rendering and added observable TTFB, download, JSON parse, and Resource Timing phases to samples.
5. Expanded CLI commands to ping, read, write, concurrency, sustained, and compare, with repeated runs, cooldown, fixed rate, duration, cancellation timeout, observed in-flight count, CSV/JSON exports, and conservative heavy-test guards.
6. Kept per-request Supabase clients. Local initialization cost was small and request-specific abort signals are needed for safe cancellation. No database DDL or infrastructure plan change was applied.

These changes improve measurement accuracy and benchmark client work. A production latency reduction is not yet demonstrated by a matched before/after experiment.
