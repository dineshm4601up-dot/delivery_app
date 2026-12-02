-- ============================================================================
-- 0009_part2_storage.sql
-- Private Storage buckets for delivery photos and signatures. Objects are
-- keyed as "<agent_auth_uid>/<delivery_attempt_id>.<ext>" so an agent's own
-- storage policy (path prefix = their own auth.uid()) is enough to scope
-- access without needing a lookup back into delivery_attempts.
-- No public access - files are only reachable via signed URLs issued by the
-- server (src/lib/supabase/storage.ts), or directly by the uploading agent
-- or an admin.
-- ============================================================================

insert into storage.buckets (id, name, public)
values ('delivery-photos', 'delivery-photos', false)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('signatures', 'signatures', false)
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- delivery-photos
-- ----------------------------------------------------------------------------
drop policy if exists "delivery_photos_agent_insert" on storage.objects;
create policy "delivery_photos_agent_insert"
  on storage.objects for insert
  with check (
    bucket_id = 'delivery-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "delivery_photos_agent_select" on storage.objects;
create policy "delivery_photos_agent_select"
  on storage.objects for select
  using (
    bucket_id = 'delivery-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "delivery_photos_admin_select" on storage.objects;
create policy "delivery_photos_admin_select"
  on storage.objects for select
  using (bucket_id = 'delivery-photos' and public.is_admin());

-- ----------------------------------------------------------------------------
-- signatures
-- ----------------------------------------------------------------------------
drop policy if exists "signatures_agent_insert" on storage.objects;
create policy "signatures_agent_insert"
  on storage.objects for insert
  with check (
    bucket_id = 'signatures'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "signatures_agent_select" on storage.objects;
create policy "signatures_agent_select"
  on storage.objects for select
  using (
    bucket_id = 'signatures'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "signatures_admin_select" on storage.objects;
create policy "signatures_admin_select"
  on storage.objects for select
  using (bucket_id = 'signatures' and public.is_admin());
