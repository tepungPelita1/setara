create extension if not exists pg_cron;

create schema private;
revoke all on schema private from public, anon, authenticated;
