# Sanitization check

The export was assembled from an explicit file list and the source-only `src/`, `scripts/`, and `supabase/` directories. `.env`, `.env.local`, other environment files, `node_modules`, `.next`, and `.git` were excluded.

On 2026-12-13, the package was scanned for credential-shaped Supabase keys, JWTs, password-bearing PostgreSQL URLs, and private-key headers; no files matched. Two secret values present in the source project's local environment file were compared against every exported file without printing the values; neither appeared. The ZIP entry list was checked for excluded paths.

This check covers known local secrets and common credential formats. Review again before redistribution if additional secrets may have been stored in source files or reports outside the local environment file.
