-- ============================================================================
-- 0002_schema.sql
-- Core Part 1 schema: profiles, customers, customer_addresses,
-- product_categories, products, routes, route_customers, agent_routes.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- profiles
-- One row per auth.users row. Source of truth for role-based access.
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'AGENT' check (role in ('ADMIN', 'AGENT')),
  full_name text not null,
  phone text,
  employee_code text unique,
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'INACTIVE')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_role on public.profiles (role);
create index if not exists idx_profiles_status on public.profiles (status);

comment on table public.profiles is 'Application profile for every auth.users row. role drives RBAC (ADMIN/AGENT).';

-- ----------------------------------------------------------------------------
-- customers
-- ----------------------------------------------------------------------------
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  customer_code text not null unique,
  customer_name text not null,
  phone text,
  credit_limit numeric(12, 2) not null default 0 check (credit_limit >= 0),
  opening_balance numeric(12, 2) not null default 0,
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'INACTIVE')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_customers_status on public.customers (status);
create index if not exists idx_customers_customer_name on public.customers (customer_name);

-- ----------------------------------------------------------------------------
-- customer_addresses
-- One-to-many so future delivery features can add multiple addresses per
-- customer without a schema change. Part 1 UI treats the is_primary row as
-- "the" customer address.
-- ----------------------------------------------------------------------------
create table if not exists public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers (id) on delete cascade,
  address_line text not null,
  area text,
  city text,
  latitude numeric(9, 6),
  longitude numeric(9, 6),
  is_primary boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_customer_addresses_customer_id on public.customer_addresses (customer_id);
create index if not exists idx_customer_addresses_area on public.customer_addresses (area);
create index if not exists idx_customer_addresses_city on public.customer_addresses (city);

-- Only one primary address per customer.
create unique index if not exists uq_customer_addresses_one_primary
  on public.customer_addresses (customer_id)
  where (is_primary);

-- ----------------------------------------------------------------------------
-- product_categories
-- ----------------------------------------------------------------------------
create table if not exists public.product_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'INACTIVE')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- products
-- ----------------------------------------------------------------------------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  product_code text not null unique,
  product_name text not null,
  category_id uuid references public.product_categories (id) on delete set null,
  unit text not null,
  barcode text unique,
  qr_code text unique,
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'INACTIVE')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_category_id on public.products (category_id);
create index if not exists idx_products_status on public.products (status);
create index if not exists idx_products_product_name on public.products (product_name);

-- ----------------------------------------------------------------------------
-- routes
-- ----------------------------------------------------------------------------
create table if not exists public.routes (
  id uuid primary key default gen_random_uuid(),
  route_name text not null unique,
  description text,
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'INACTIVE')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_routes_status on public.routes (status);

-- ----------------------------------------------------------------------------
-- route_customers
-- Ordered stop list for a route. sequence_number defines visit order.
-- ----------------------------------------------------------------------------
create table if not exists public.route_customers (
  id uuid primary key default gen_random_uuid(),
  route_id uuid not null references public.routes (id) on delete cascade,
  customer_id uuid not null references public.customers (id) on delete cascade,
  sequence_number integer not null check (sequence_number > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (route_id, customer_id),
  constraint uq_route_customers_route_sequence
    unique (route_id, sequence_number) deferrable initially immediate
);

create index if not exists idx_route_customers_route_id on public.route_customers (route_id);
create index if not exists idx_route_customers_customer_id on public.route_customers (customer_id);

-- ----------------------------------------------------------------------------
-- agent_routes
-- Assignment history: many rows per route over time, but only one row per
-- route may be ACTIVE at once (enforced by the partial unique index below).
-- ----------------------------------------------------------------------------
create table if not exists public.agent_routes (
  id uuid primary key default gen_random_uuid(),
  route_id uuid not null references public.routes (id) on delete cascade,
  agent_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'INACTIVE')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_agent_routes_route_id on public.agent_routes (route_id);
create index if not exists idx_agent_routes_agent_id on public.agent_routes (agent_id);

-- Only one active agent assignment per route at a time.
create unique index if not exists uq_agent_routes_one_active_per_route
  on public.agent_routes (route_id)
  where (status = 'ACTIVE');
