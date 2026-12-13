-- The server uses a Supabase secret key, which acts as service_role.
-- RLS bypass does not replace table privileges.
grant usage on schema public to service_role;
grant select, insert, update, delete on table public.todos to service_role;
revoke all on table public.todos from anon, authenticated;
