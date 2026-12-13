-- Read-only audit for the dedicated Supabase test project. Run in a private SQL editor.
-- Save output once before and once after each benchmark. Do not reset shared statistics.
-- Confirm the connected project and region in Supabase Project Settings before running.
select now() as snapshot_at, current_database() as database_name, version() as postgres_version;
select name, setting, unit from pg_settings where name in ('max_connections','shared_buffers','work_mem','effective_cache_size','statement_timeout','idle_in_transaction_session_timeout');
select extname, extversion from pg_extension order by extname;
select schemaname, tablename, tableowner, rowsecurity from pg_tables where schemaname='public' order by tablename;
select table_name, column_name, data_type, is_nullable from information_schema.columns where table_schema='public' order by table_name, ordinal_position;
select conrelid::regclass as table_name, conname, contype, pg_get_constraintdef(oid) as definition from pg_constraint where connamespace='public'::regnamespace order by conrelid::regclass::text, conname;
select tablename, indexname, indexdef from pg_indexes where schemaname='public' order by tablename,indexname;
select schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check from pg_policies where schemaname='public' order by tablename,policyname;
select routine_name, routine_type, security_type from information_schema.routines where specific_schema='public' order by routine_name;
select trigger_name, event_object_table, action_timing, event_manipulation, action_statement from information_schema.triggers where trigger_schema='public' order by event_object_table,trigger_name;
select grantee, table_name, privilege_type from information_schema.role_table_grants where table_schema='public' order by table_name,grantee,privilege_type;
select pg_size_pretty(pg_relation_size('public.todos')) as table_size, pg_size_pretty(pg_indexes_size('public.todos')) as indexes_size;

-- Cumulative counters: compare deltas from two snapshots with identical workload windows.
select now() as snapshot_at, datname, numbackends, xact_commit, xact_rollback, blks_read, blks_hit, tup_returned, tup_fetched, tup_inserted, tup_updated, tup_deleted, deadlocks, temp_files, temp_bytes from pg_stat_database where datname=current_database();
select relname, seq_scan, seq_tup_read, idx_scan, idx_tup_fetch, n_live_tup, n_dead_tup, last_analyze, last_autoanalyze from pg_stat_user_tables where schemaname='public' order by relname;
select relname,indexrelname,idx_scan,idx_tup_read,idx_tup_fetch from pg_stat_user_indexes where schemaname='public' order by relname,indexrelname;
select backend_type, state, wait_event_type, wait_event, count(*) as sessions, max(now()-xact_start) as longest_transaction from pg_stat_activity where datname=current_database() group by backend_type,state,wait_event_type,wait_event order by sessions desc;
select locktype,mode,granted,count(*) as locks from pg_locks group by locktype,mode,granted order by locks desc;

-- Optional: run only if pg_stat_statements is installed and accessible. Query text is omitted.
-- select queryid,calls,total_exec_time,mean_exec_time,rows,shared_blks_hit,shared_blks_read from pg_stat_statements order by total_exec_time desc limit 20;

-- Replace both example IDs with real fixture IDs from the same test run. These are read-only.
explain (analyze,buffers) select id,title,is_completed,priority,created_at from public.todos where id='00000000-0000-0000-0000-000000000000' and benchmark_run_id='00000000-0000-0000-0000-000000000000';
explain (analyze,buffers) select id,title,is_completed,priority,created_at from public.todos where benchmark_run_id='00000000-0000-0000-0000-000000000000' limit 100;
explain (analyze,buffers) select id,title,is_completed,priority,created_at from public.todos where benchmark_run_id='00000000-0000-0000-0000-000000000000' limit 1000;
