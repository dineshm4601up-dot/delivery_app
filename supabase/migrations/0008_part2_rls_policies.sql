-- ============================================================================
-- 0008_part2_rls_policies.sql
-- Row Level Security for all Part 2 Phase 1 tables.
--
-- ADMIN (public.is_admin()): full access to everything, same as Part 1.
-- AGENT:
--   - orders / order_items / deliveries / parcels / parcel_items: SELECT
--     only, scoped through deliveries.route_id -> agent_routes (ACTIVE),
--     the same join shape as the Part 1 customers_agent_select policy.
--   - delivery_attempts / delivery_attempt_items / proof_of_delivery: this
--     is the one deliberate, narrow exception to "agents are read-only" -
--     an agent may INSERT/UPDATE their OWN attempts (agent_id = auth.uid()),
--     and only for a delivery on the route they are currently ACTIVE on.
--     This is exactly what delivery execution requires and does not extend
--     write access to any other table.
-- ============================================================================

alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.deliveries enable row level security;
alter table public.parcels enable row level security;
alter table public.parcel_items enable row level security;
alter table public.delivery_attempts enable row level security;
alter table public.delivery_attempt_items enable row level security;
alter table public.proof_of_delivery enable row level security;

-- ----------------------------------------------------------------------------
-- orders
-- ----------------------------------------------------------------------------
drop policy if exists "orders_admin_all" on public.orders;
create policy "orders_admin_all"
  on public.orders for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "orders_agent_select" on public.orders;
create policy "orders_agent_select"
  on public.orders for select
  using (
    exists (
      select 1
      from public.deliveries d
      join public.agent_routes ar on ar.route_id = d.route_id and ar.status = 'ACTIVE'
      where d.order_id = orders.id and ar.agent_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- order_items
-- ----------------------------------------------------------------------------
drop policy if exists "order_items_admin_all" on public.order_items;
create policy "order_items_admin_all"
  on public.order_items for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "order_items_agent_select" on public.order_items;
create policy "order_items_agent_select"
  on public.order_items for select
  using (
    exists (
      select 1
      from public.deliveries d
      join public.agent_routes ar on ar.route_id = d.route_id and ar.status = 'ACTIVE'
      where d.order_id = order_items.order_id and ar.agent_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- deliveries
-- ----------------------------------------------------------------------------
drop policy if exists "deliveries_admin_all" on public.deliveries;
create policy "deliveries_admin_all"
  on public.deliveries for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "deliveries_agent_select" on public.deliveries;
create policy "deliveries_agent_select"
  on public.deliveries for select
  using (
    exists (
      select 1 from public.agent_routes ar
      where ar.route_id = deliveries.route_id and ar.status = 'ACTIVE' and ar.agent_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- parcels
-- ----------------------------------------------------------------------------
drop policy if exists "parcels_admin_all" on public.parcels;
create policy "parcels_admin_all"
  on public.parcels for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "parcels_agent_select" on public.parcels;
create policy "parcels_agent_select"
  on public.parcels for select
  using (
    exists (
      select 1
      from public.deliveries d
      join public.agent_routes ar on ar.route_id = d.route_id and ar.status = 'ACTIVE'
      where d.id = parcels.delivery_id and ar.agent_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- parcel_items
-- ----------------------------------------------------------------------------
drop policy if exists "parcel_items_admin_all" on public.parcel_items;
create policy "parcel_items_admin_all"
  on public.parcel_items for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "parcel_items_agent_select" on public.parcel_items;
create policy "parcel_items_agent_select"
  on public.parcel_items for select
  using (
    exists (
      select 1
      from public.parcels p
      join public.deliveries d on d.id = p.delivery_id
      join public.agent_routes ar on ar.route_id = d.route_id and ar.status = 'ACTIVE'
      where p.id = parcel_items.parcel_id and ar.agent_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- delivery_attempts
-- ----------------------------------------------------------------------------
drop policy if exists "delivery_attempts_admin_all" on public.delivery_attempts;
create policy "delivery_attempts_admin_all"
  on public.delivery_attempts for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "delivery_attempts_agent_select" on public.delivery_attempts;
create policy "delivery_attempts_agent_select"
  on public.delivery_attempts for select
  using (agent_id = auth.uid());

drop policy if exists "delivery_attempts_agent_insert" on public.delivery_attempts;
create policy "delivery_attempts_agent_insert"
  on public.delivery_attempts for insert
  with check (
    agent_id = auth.uid()
    and exists (
      select 1
      from public.deliveries d
      join public.agent_routes ar on ar.route_id = d.route_id and ar.status = 'ACTIVE'
      where d.id = delivery_attempts.delivery_id and ar.agent_id = auth.uid()
    )
  );

drop policy if exists "delivery_attempts_agent_update" on public.delivery_attempts;
create policy "delivery_attempts_agent_update"
  on public.delivery_attempts for update
  using (agent_id = auth.uid())
  with check (
    agent_id = auth.uid()
    and exists (
      select 1
      from public.deliveries d
      join public.agent_routes ar on ar.route_id = d.route_id and ar.status = 'ACTIVE'
      where d.id = delivery_attempts.delivery_id and ar.agent_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- delivery_attempt_items
-- ----------------------------------------------------------------------------
drop policy if exists "delivery_attempt_items_admin_all" on public.delivery_attempt_items;
create policy "delivery_attempt_items_admin_all"
  on public.delivery_attempt_items for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "delivery_attempt_items_agent_select" on public.delivery_attempt_items;
create policy "delivery_attempt_items_agent_select"
  on public.delivery_attempt_items for select
  using (
    exists (
      select 1 from public.delivery_attempts da
      where da.id = delivery_attempt_items.delivery_attempt_id and da.agent_id = auth.uid()
    )
  );

drop policy if exists "delivery_attempt_items_agent_insert" on public.delivery_attempt_items;
create policy "delivery_attempt_items_agent_insert"
  on public.delivery_attempt_items for insert
  with check (
    exists (
      select 1 from public.delivery_attempts da
      where da.id = delivery_attempt_items.delivery_attempt_id and da.agent_id = auth.uid()
    )
  );

drop policy if exists "delivery_attempt_items_agent_update" on public.delivery_attempt_items;
create policy "delivery_attempt_items_agent_update"
  on public.delivery_attempt_items for update
  using (
    exists (
      select 1 from public.delivery_attempts da
      where da.id = delivery_attempt_items.delivery_attempt_id and da.agent_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.delivery_attempts da
      where da.id = delivery_attempt_items.delivery_attempt_id and da.agent_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- proof_of_delivery
-- ----------------------------------------------------------------------------
drop policy if exists "proof_of_delivery_admin_all" on public.proof_of_delivery;
create policy "proof_of_delivery_admin_all"
  on public.proof_of_delivery for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "proof_of_delivery_agent_select" on public.proof_of_delivery;
create policy "proof_of_delivery_agent_select"
  on public.proof_of_delivery for select
  using (
    exists (
      select 1 from public.delivery_attempts da
      where da.id = proof_of_delivery.delivery_attempt_id and da.agent_id = auth.uid()
    )
  );

drop policy if exists "proof_of_delivery_agent_insert" on public.proof_of_delivery;
create policy "proof_of_delivery_agent_insert"
  on public.proof_of_delivery for insert
  with check (
    exists (
      select 1 from public.delivery_attempts da
      where da.id = proof_of_delivery.delivery_attempt_id and da.agent_id = auth.uid()
    )
  );
