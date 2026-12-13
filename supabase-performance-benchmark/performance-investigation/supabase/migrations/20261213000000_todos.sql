create extension if not exists pgcrypto;
create extension if not exists pg_trgm;
create table if not exists public.todos (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(btrim(title)) between 1 and 200),
  description text check (description is null or length(description) <= 2000),
  is_completed boolean not null default false,
  priority text not null default 'medium' check (priority in ('low','medium','high')),
  benchmark_run_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists todos_user_created_idx on public.todos (created_at desc, id desc) where benchmark_run_id is null;
create index if not exists todos_status_priority_created_idx on public.todos (is_completed, priority, created_at desc) where benchmark_run_id is null;
create index if not exists todos_benchmark_run_idx on public.todos (benchmark_run_id) where benchmark_run_id is not null;
create index if not exists todos_title_trgm_idx on public.todos using gin (title gin_trgm_ops);
create or replace function public.set_todos_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists todos_updated_at on public.todos;
create trigger todos_updated_at before update on public.todos for each row execute function public.set_todos_updated_at();
alter table public.todos enable row level security;
revoke all on public.todos from anon, authenticated;
