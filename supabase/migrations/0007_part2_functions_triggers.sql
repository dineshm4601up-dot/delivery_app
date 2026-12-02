-- ============================================================================
-- 0007_part2_functions_triggers.sql
-- updated_at maintenance for all Part 2 tables, order_number/parcel_code
-- generators, and a guard that keeps delivery_attempts.agent_id pointed at
-- whichever agent is currently ACTIVE on the delivery's route.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- updated_at triggers (reuses public.set_updated_at() from 0003)
-- ----------------------------------------------------------------------------
drop trigger if exists trg_orders_updated_at on public.orders;
create trigger trg_orders_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

drop trigger if exists trg_order_items_updated_at on public.order_items;
create trigger trg_order_items_updated_at
  before update on public.order_items
  for each row execute function public.set_updated_at();

drop trigger if exists trg_deliveries_updated_at on public.deliveries;
create trigger trg_deliveries_updated_at
  before update on public.deliveries
  for each row execute function public.set_updated_at();

drop trigger if exists trg_parcels_updated_at on public.parcels;
create trigger trg_parcels_updated_at
  before update on public.parcels
  for each row execute function public.set_updated_at();

drop trigger if exists trg_delivery_attempts_updated_at on public.delivery_attempts;
create trigger trg_delivery_attempts_updated_at
  before update on public.delivery_attempts
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- set_order_number(): assigns 'ORD-00001' style codes on insert if not
-- already supplied.
-- ----------------------------------------------------------------------------
create or replace function public.set_order_number()
returns trigger
language plpgsql
as $$
begin
  if new.order_number is null then
    new.order_number := 'ORD-' || lpad(nextval('public.order_number_seq')::text, 5, '0');
  end if;
  return new;
end;
$$;

drop trigger if exists trg_orders_set_number on public.orders;
create trigger trg_orders_set_number
  before insert on public.orders
  for each row execute function public.set_order_number();

-- ----------------------------------------------------------------------------
-- set_parcel_code(): assigns 'PCL-00001' style codes on insert if not
-- already supplied.
-- ----------------------------------------------------------------------------
create or replace function public.set_parcel_code()
returns trigger
language plpgsql
as $$
begin
  if new.parcel_code is null then
    new.parcel_code := 'PCL-' || lpad(nextval('public.parcel_code_seq')::text, 5, '0');
  end if;
  return new;
end;
$$;

drop trigger if exists trg_parcels_set_code on public.parcels;
create trigger trg_parcels_set_code
  before insert on public.parcels
  for each row execute function public.set_parcel_code();

-- ----------------------------------------------------------------------------
-- check_delivery_attempt_agent_route(): guarantees a delivery_attempts row
-- can only be created/reassigned to the agent currently ACTIVE on that
-- delivery's route - mirrors check_agent_routes_agent_role() from 0003.
-- This is enforced at the DB layer in addition to RLS (defense in depth):
-- even a request that somehow passed RLS could not attach an attempt to the
-- wrong agent.
-- ----------------------------------------------------------------------------
create or replace function public.check_delivery_attempt_agent_route()
returns trigger
language plpgsql
as $$
declare
  v_route_id uuid;
  v_active_agent uuid;
begin
  select d.route_id into v_route_id
  from public.deliveries d
  where d.id = new.delivery_id;

  if v_route_id is null then
    raise exception 'delivery % has no assigned route', new.delivery_id;
  end if;

  select ar.agent_id into v_active_agent
  from public.agent_routes ar
  where ar.route_id = v_route_id and ar.status = 'ACTIVE';

  if v_active_agent is null or v_active_agent <> new.agent_id then
    raise exception 'agent % is not the active agent for this delivery''s route', new.agent_id;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_delivery_attempts_check_agent on public.delivery_attempts;
create trigger trg_delivery_attempts_check_agent
  before insert or update of agent_id, delivery_id on public.delivery_attempts
  for each row execute function public.check_delivery_attempt_agent_route();
