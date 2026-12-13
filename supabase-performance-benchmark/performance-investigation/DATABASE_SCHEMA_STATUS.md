# Database schema status

The checked-in migrations are the complete **declared schema in this repository**. `supabase/migrations/20261213000000_todos.sql` creates `public.todos`, its UUID primary key and four secondary indexes, `public.set_todos_updated_at()`, its update trigger, and enables RLS. `supabase/migrations/20261213000001_grant_todos_service_role.sql` grants `service_role` access and revokes `anon` and `authenticated` table privileges. No foreign keys or RLS policy definitions appear in the checked-in migrations. Extensions declared are `pgcrypto` and `pg_trgm`.

The **deployed database schema has not been independently dumped or compared** with the migrations. It may differ. `DATABASE_AUDIT.sql` contains read-only catalog queries to verify actual tables, columns, constraints, indexes, extensions, functions, triggers, policies, and grants on the authorized target. Do not treat this source snapshot as proof of the live schema.
