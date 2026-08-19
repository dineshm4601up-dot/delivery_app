-- ============================================================================
-- 0001_extensions.sql
-- Enables extensions required by later migrations.
-- Safe to re-run.
-- ============================================================================

create extension if not exists pgcrypto with schema extensions;
