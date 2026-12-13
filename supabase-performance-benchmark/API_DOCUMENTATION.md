# API documentation

All routes are local-only, uncached, and return `{ "data": ..., "error": null, "timing": { "supabaseMs": 0, "backendMs": 0, "handlerMs": 0, "postgresMs": null } }`. Errors set `data` to null and `error` to `{code,message}`. Durations are milliseconds from `performance.now()`. `Server-Timing` exposes `supabase`, `backend`, and `handler`; `Cache-Control` is `no-store`.

| Method | Path | Input | Success |
|---|---|---|---|
| POST | `/api/todos` | `{title, description?, is_completed?, priority?}` | 201, task |
| GET | `/api/todos` | `page`, `limit` (1–100), `status`, `priority`, `sort`, `q` | 200, `{todos,count,page,limit}` |
| GET | `/api/todos/:id` | UUID path | 200, task |
| PATCH | `/api/todos/:id` | nonempty subset of task fields | 200, task |
| DELETE | `/api/todos/:id` | UUID path | 200, `{id}` |
| POST | `/api/todos/bulk` | `{todos:[...]}` (1–1000) | 201, `{inserted}` |
| GET | `/api/todos/search` | same query as list; use `q` | 200, list result |
| GET | `/api/todos/count` | none | 200, `{count}` |
| GET | `/api/health` | none | 200, `{status:"connected"}` |
| POST | `/api/benchmark` | actions below | 200, action result |

Benchmark action bodies:

- `{ "action":"seed", "runId":"UUID", "count":100, "confirmHeavy":true }` inserts up to 1,000 tagged fixtures per call and returns IDs.
- `{ "action":"sample", "runId":"UUID", "operation":"read_100", "fixtureId":"UUID" }` executes one measured operation. `fixtureId` is required for `read_one`, `update_one`, and `delete_one`.
- `{ "action":"cleanup", "runId":"UUID" }` deletes only rows tagged by the supplied run ID.

Operations: `read_one`, `read_10`, `read_100`, `read_1000`, `filtered`, `sorted`, `search`, `count`, `insert_one`, `update_one`, `delete_one`, `bulk_10`, `bulk_100`, `bulk_1000`.

Validation errors return 400, missing tasks 404, unauthenticated protected requests 401 with a `WWW-Authenticate` challenge, disallowed remote or cross-origin access 403, oversized bodies 413, unconfigured database or credentials 503, and unexpected errors 500. Local browser and CLI requests need no login. With `BENCHMARK_PUBLIC_ENABLED=true`, all remote page and API requests require HTTP Basic credentials from `BENCHMARK_ACCESS_USER` and `BENCHMARK_ACCESS_PASSWORD`. Cross-origin browser requests are rejected by the `Origin` check.
