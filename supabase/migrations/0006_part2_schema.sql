-- ============================================================================
-- 0006_part2_schema.sql
-- Part 2 Phase 1 (core delivery loop) schema: orders, order_items, deliveries,
-- parcels, parcel_items, delivery_attempts, delivery_attempt_items,
-- proof_of_delivery.
--
-- Design notes:
--  - orders <-> deliveries is 1:1 for this phase (deliveries.order_id is
--    unique). Extensible later to 1:many without breaking anything, since
--    deliveries is already its own table.
--  - A delivery's agent is always "whoever is currently ACTIVE on
--    deliveries.route_id" via the existing agent_routes table - no separate
--    delivery_assignments table, so there is exactly one source of truth for
--    "who delivers this," matching how route_customers already works.
--  - order_number / parcel_code are human-readable sequential codes assigned
--    by a trigger (see 0007_part2_functions_triggers.sql) using a Postgres
--    sequence, avoiding app-side race conditions on concurrent creates.
-- ============================================================================

create sequence if not exists public.order_number_seq;
create sequence if not exists public.parcel_code_seq;

-- ----------------------------------------------------------------------------
-- orders
-- ----------------------------------------------------------------------------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique,
  customer_id uuid not null references public.customers (id),
  status text not null default 'DRAFT' check (status in (
    'DRAFT', 'CONFIRMED', 'PREPARING', 'READY_FOR_DISPATCH', 'DISPATCHED',
    'OUT_FOR_DELIVERY', 'DELIVERED', 'PARTIALLY_DELIVERED', 'FAILED', 'CANCELLED', 'RETURNED'
  )),
  remarks text,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_orders_customer_id on public.orders (customer_id);
create index if not exists idx_orders_status on public.orders (status);

comment on table public.orders is 'Admin-created order header. Phase 1 wires DRAFT->CONFIRMED->DISPATCHED->OUT_FOR_DELIVERY->DELIVERED/PARTIALLY_DELIVERED/FAILED and CANCELLED before dispatch; PREPARING/READY_FOR_DISPATCH are reserved for a future warehouse-ops phase.';

-- ----------------------------------------------------------------------------
-- order_items
-- ----------------------------------------------------------------------------
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid not null references public.products (id),
  quantity numeric(12, 2) not null check (quantity > 0),
  unit_price numeric(12, 2) not null check (unit_price >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_order_items_order_id on public.order_items (order_id);
create index if not exists idx_order_items_product_id on public.order_items (product_id);

-- ----------------------------------------------------------------------------
-- deliveries
-- ----------------------------------------------------------------------------
create table if not exists public.deliveries (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders (id) on delete cascade,
  route_id uuid references public.routes (id),
  scheduled_date date not null default current_date,
  priority text not null default 'MEDIUM' check (priority in ('LOW', 'MEDIUM', 'HIGH')),
  sequence_number integer,
  instructions text,
  status text not null default 'PENDING' check (status in (
    'PENDING', 'ASSIGNED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'PARTIALLY_DELIVERED', 'FAILED', 'CANCELLED'
  )),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_deliveries_route_id on public.deliveries (route_id);
create index if not exists idx_deliveries_status on public.deliveries (status);
create index if not exists idx_deliveries_scheduled_date on public.deliveries (scheduled_date);

-- ----------------------------------------------------------------------------
-- parcels
-- ----------------------------------------------------------------------------
create table if not exists public.parcels (
  id uuid primary key default gen_random_uuid(),
  delivery_id uuid not null references public.deliveries (id) on delete cascade,
  parcel_code text unique,
  status text not null default 'CREATED' check (status in (
    'CREATED', 'PACKED', 'DISPATCHED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'FAILED', 'RETURNED'
  )),
  weight_kg numeric(8, 2),
  created_at timestamptz not null default now(),
  dispatched_at timestamptz,
  delivered_at timestamptz,
  updated_at timestamptz not null default now()
);

create index if not exists idx_parcels_delivery_id on public.parcels (delivery_id);
create index if not exists idx_parcels_status on public.parcels (status);

comment on column public.parcels.parcel_code is 'Human-readable code (e.g. PCL-10001), also the literal value encoded in the printed QR/barcode that the agent scans.';

-- ----------------------------------------------------------------------------
-- parcel_items
-- ----------------------------------------------------------------------------
create table if not exists public.parcel_items (
  id uuid primary key default gen_random_uuid(),
  parcel_id uuid not null references public.parcels (id) on delete cascade,
  order_item_id uuid not null references public.order_items (id),
  quantity numeric(12, 2) not null check (quantity > 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_parcel_items_parcel_id on public.parcel_items (parcel_id);
create index if not exists idx_parcel_items_order_item_id on public.parcel_items (order_item_id);

-- ----------------------------------------------------------------------------
-- delivery_attempts
-- One row per agent attempt at a delivery (normally one, but the model
-- allows a second attempt after a FAILED result).
-- ----------------------------------------------------------------------------
create table if not exists public.delivery_attempts (
  id uuid primary key default gen_random_uuid(),
  delivery_id uuid not null references public.deliveries (id) on delete cascade,
  agent_id uuid not null references public.profiles (id),
  attempt_number integer not null default 1,
  result text check (result in ('DELIVERED', 'PARTIALLY_DELIVERED', 'FAILED')),
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  check_in_at timestamptz,
  check_in_latitude numeric(9, 6),
  check_in_longitude numeric(9, 6),
  check_out_at timestamptz,
  check_out_latitude numeric(9, 6),
  check_out_longitude numeric(9, 6),
  failure_reason text check (failure_reason in (
    'CUSTOMER_NOT_AVAILABLE', 'WRONG_ADDRESS', 'CUSTOMER_REFUSED', 'VEHICLE_ISSUE',
    'PRODUCT_DAMAGED', 'INSUFFICIENT_QUANTITY', 'OTHER'
  )),
  failure_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_delivery_attempts_delivery_id on public.delivery_attempts (delivery_id);
create index if not exists idx_delivery_attempts_agent_id on public.delivery_attempts (agent_id);
create unique index if not exists uq_delivery_attempts_delivery_attempt_number
  on public.delivery_attempts (delivery_id, attempt_number);

-- ----------------------------------------------------------------------------
-- delivery_attempt_items
-- Per-product expected vs delivered quantity for one attempt. A variance
-- reason is required whenever delivered differs from expected.
-- ----------------------------------------------------------------------------
create table if not exists public.delivery_attempt_items (
  id uuid primary key default gen_random_uuid(),
  delivery_attempt_id uuid not null references public.delivery_attempts (id) on delete cascade,
  order_item_id uuid not null references public.order_items (id),
  expected_quantity numeric(12, 2) not null,
  delivered_quantity numeric(12, 2) not null default 0,
  variance_reason text check (variance_reason in (
    'SHORT_STOCK', 'DAMAGED', 'CUSTOMER_REJECTED', 'INCORRECT_ITEM', 'OTHER'
  )),
  created_at timestamptz not null default now(),
  constraint chk_delivery_attempt_items_variance_reason
    check (delivered_quantity = expected_quantity or variance_reason is not null),
  constraint uq_delivery_attempt_items_attempt_order_item unique (delivery_attempt_id, order_item_id)
);

create index if not exists idx_delivery_attempt_items_attempt_id on public.delivery_attempt_items (delivery_attempt_id);

-- ----------------------------------------------------------------------------
-- proof_of_delivery
-- One row per delivery_attempt. signature_path / photo_path are object paths
-- in the private "signatures" / "delivery-photos" Storage buckets (see
-- 0009_part2_storage.sql), not public URLs.
-- ----------------------------------------------------------------------------
create table if not exists public.proof_of_delivery (
  id uuid primary key default gen_random_uuid(),
  delivery_attempt_id uuid not null unique references public.delivery_attempts (id) on delete cascade,
  signature_path text,
  photo_path text,
  notes text,
  captured_at timestamptz not null default now()
);
