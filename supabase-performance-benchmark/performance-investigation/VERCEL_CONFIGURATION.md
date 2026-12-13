# Vercel configuration and observed deployment

- Public deployment URL supplied for read-only inspection: `https://supabase-performance-benchmark.vercel.app/`.
- `next.config.ts` is included. The repository has **no `vercel.json` file**. Project-level Vercel settings and environment variable values were not available for this export.
- A protected `HEAD /api/health` request on 2026-12-13 returned HTTP 401 and `X-Vercel-Id: bom1::bom1::…`. This supports a Mumbai function region for that one invocation. It does not establish region stability during load or the Supabase database region.
- The newly added `/api/diagnostics/ping` returned 404 on that deployment because the local changes had not been deployed. Local ping results are in `DIAGNOSTIC_PING_RESULTS.json`.
- No production load was run. The user requested local-only testing.

Vercel documents that `x-vercel-id` includes the function execution region: https://vercel.com/docs/headers/request-headers .
