-- ============================================================================
-- 0003_functions_triggers.sql
-- updated_at maintenance, auth.users -> profiles provisioning, is_admin()
-- helper for RLS, and a guard that keeps agent_routes.agent_id pointed at an
-- AGENT profile.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- set_updated_at(): generic trigger fn, stamps updated_at = now() on UPDATE.
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_customers_updated_at on public.customers;
create trigger trg_customers_updated_at
  before update on public.customers
  for each row execute function public.set_updated_at();

drop trigger if exists trg_customer_addresses_updated_at on public.customer_addresses;
create trigger trg_customer_addresses_updated_at
  before update on public.customer_addresses
  for each row execute function public.set_updated_at();

drop trigger if exists trg_product_categories_updated_at on public.product_categories;
create trigger trg_product_categories_updated_at
  before update on public.product_categories
  for each row execute function public.set_updated_at();

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

drop trigger if exists trg_routes_updated_at on public.routes;
create trigger trg_routes_updated_at
  before update on public.routes
  for each row execute function public.set_updated_at();

drop trigger if exists trg_route_customers_updated_at on public.route_customers;
create trigger trg_route_customers_updated_at
  before update on public.route_customers
  for each row execute function public.set_updated_at();

drop trigger if exists trg_agent_routes_updated_at on public.agent_routes;
create trigger trg_agent_routes_updated_at
  before update on public.agent_routes
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- handle_new_user(): auto-create a profiles row whenever a new auth.users
-- row is inserted. Role defaults to AGENT; promote to ADMIN manually (see
-- README "How to connect Supabase"). full_name comes from user metadata
-- (set by the signup/admin-create-user call) with a safe fallback.
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'role', 'AGENT')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists trg_on_auth_user_created on auth.users;
create trigger trg_on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- is_admin(): security-definer helper used by RLS policies. Bypasses RLS
-- internally (definer runs as the function owner) so policies that call it
-- do not recurse back into themselves while checking the caller's role.
-- ----------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'ADMIN' and status = 'ACTIVE'
  );
$$;

-- ----------------------------------------------------------------------------
-- check_agent_routes_agent_role(): guarantees agent_routes.agent_id always
-- points at a profile with role = 'AGENT'. A plain CHECK constraint cannot
-- reference another table, so this is enforced with a trigger instead.
-- ----------------------------------------------------------------------------
create or replace function public.check_agent_routes_agent_role()
returns trigger
language plpgsql
as $$
begin
  if not exists (
    select 1 from public.profiles
    where id = new.agent_id and role = 'AGENT'
  ) then
    raise exception 'agent_routes.agent_id must reference a profile with role = AGENT';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_agent_routes_check_role on public.agent_routes;
create trigger trg_agent_routes_check_role
  before insert or update of agent_id on public.agent_routes
  for each row execute function public.check_agent_routes_agent_role();
