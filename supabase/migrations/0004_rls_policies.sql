-- ============================================================================
-- 0004_rls_policies.sql
-- Row Level Security for all Part 1 tables.
--
-- ADMIN (public.is_admin()): full access to everything.
-- AGENT: read-only, and only within their own scope:
--   - their own profiles row
--   - routes they are currently (ACTIVE) assigned to
--   - route_customers / customers / customer_addresses reachable through
--     those routes
--   - their own agent_routes rows
-- Agents get NO access to products / product_categories in Part 1 (not in
-- their listed capability set), and no access to agent_routes rows other
-- than their own.
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.customers enable row level security;
alter table public.customer_addresses enable row level security;
alter table public.product_categories enable row level security;
alter table public.products enable row level security;
alter table public.routes enable row level security;
alter table public.route_customers enable row level security;
alter table public.agent_routes enable row level security;

-- ----------------------------------------------------------------------------
-- profiles
-- ----------------------------------------------------------------------------
drop policy if exists "profiles_admin_all" on public.profiles;
create policy "profiles_admin_all"
  on public.profiles for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "profiles_self_select" on public.profiles;
create policy "profiles_self_select"
  on public.profiles for select
  using (id = auth.uid());

-- ----------------------------------------------------------------------------
-- customers
-- ----------------------------------------------------------------------------
drop policy if exists "customers_admin_all" on public.customers;
create policy "customers_admin_all"
  on public.customers for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "customers_agent_select" on public.customers;
create policy "customers_agent_select"
  on public.customers for select
  using (
    exists (
      select 1
      from public.route_customers rc
      join public.agent_routes ar on ar.route_id = rc.route_id and ar.status = 'ACTIVE'
      where rc.customer_id = customers.id and ar.agent_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- customer_addresses
-- ----------------------------------------------------------------------------
drop policy if exists "customer_addresses_admin_all" on public.customer_addresses;
create policy "customer_addresses_admin_all"
  on public.customer_addresses for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "customer_addresses_agent_select" on public.customer_addresses;
create policy "customer_addresses_agent_select"
  on public.customer_addresses for select
  using (
    exists (
      select 1
      from public.route_customers rc
      join public.agent_routes ar on ar.route_id = rc.route_id and ar.status = 'ACTIVE'
      where rc.customer_id = customer_addresses.customer_id and ar.agent_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- product_categories (admin only)
-- ----------------------------------------------------------------------------
drop policy if exists "product_categories_admin_all" on public.product_categories;
create policy "product_categories_admin_all"
  on public.product_categories for all
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- products (admin only)
-- ----------------------------------------------------------------------------
drop policy if exists "products_admin_all" on public.products;
create policy "products_admin_all"
  on public.products for all
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- routes
-- ----------------------------------------------------------------------------
drop policy if exists "routes_admin_all" on public.routes;
create policy "routes_admin_all"
  on public.routes for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "routes_agent_select" on public.routes;
create policy "routes_agent_select"
  on public.routes for select
  using (
    exists (
      select 1 from public.agent_routes ar
      where ar.route_id = routes.id and ar.agent_id = auth.uid() and ar.status = 'ACTIVE'
    )
  );

-- ----------------------------------------------------------------------------
-- route_customers
-- ----------------------------------------------------------------------------
drop policy if exists "route_customers_admin_all" on public.route_customers;
create policy "route_customers_admin_all"
  on public.route_customers for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "route_customers_agent_select" on public.route_customers;
create policy "route_customers_agent_select"
  on public.route_customers for select
  using (
    exists (
      select 1 from public.agent_routes ar
      where ar.route_id = route_customers.route_id and ar.agent_id = auth.uid() and ar.status = 'ACTIVE'
    )
  );

-- ----------------------------------------------------------------------------
-- agent_routes
-- ----------------------------------------------------------------------------
drop policy if exists "agent_routes_admin_all" on public.agent_routes;
create policy "agent_routes_admin_all"
  on public.agent_routes for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "agent_routes_self_select" on public.agent_routes;
create policy "agent_routes_self_select"
  on public.agent_routes for select
  using (agent_id = auth.uid());
