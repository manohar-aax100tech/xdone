-- No schema mutation is recommended yet. The deployed Mumbai schema and query plans
-- have not been measured. This file is intentionally safe to inspect and run.
-- Apply any future CREATE INDEX / DROP INDEX / ALTER TABLE only after the before/after
-- snapshots in DATABASE_AUDIT.sql show a specific problem and the target is confirmed
-- to be the dedicated test project. Never disable RLS or remove constraints for speed.
select 'No database optimization applied: evidence pending' as decision;
