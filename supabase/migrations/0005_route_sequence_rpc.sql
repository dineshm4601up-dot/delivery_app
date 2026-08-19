-- ============================================================================
-- 0005_route_sequence_rpc.sql
-- move_route_customer(): swaps a stop's sequence_number with its immediate
-- neighbor (used by the Up/Down reorder buttons on /admin/routes/[id]).
--
-- Runs SECURITY INVOKER (the default) so it executes as the calling user and
-- remains subject to the route_customers RLS policies (admin-only writes).
-- The swap has to defer the uq_route_customers_route_sequence unique
-- constraint to the end of the transaction, otherwise the first of the two
-- UPDATEs would momentarily collide with the second row's sequence_number.
-- ============================================================================

create or replace function public.move_route_customer(
  p_route_customer_id uuid,
  p_direction text
)
returns void
language plpgsql
as $$
declare
  v_route_id uuid;
  v_current_seq integer;
  v_neighbor_id uuid;
  v_neighbor_seq integer;
begin
  if p_direction not in ('up', 'down') then
    raise exception 'p_direction must be ''up'' or ''down''';
  end if;

  select route_id, sequence_number
  into v_route_id, v_current_seq
  from public.route_customers
  where id = p_route_customer_id;

  if v_route_id is null then
    raise exception 'route_customers row % not found', p_route_customer_id;
  end if;

  if p_direction = 'up' then
    select id, sequence_number into v_neighbor_id, v_neighbor_seq
    from public.route_customers
    where route_id = v_route_id and sequence_number < v_current_seq
    order by sequence_number desc
    limit 1;
  else
    select id, sequence_number into v_neighbor_id, v_neighbor_seq
    from public.route_customers
    where route_id = v_route_id and sequence_number > v_current_seq
    order by sequence_number asc
    limit 1;
  end if;

  -- Already at the top/bottom of the route: nothing to do.
  if v_neighbor_id is null then
    return;
  end if;

  set constraints uq_route_customers_route_sequence deferred;

  update public.route_customers set sequence_number = v_neighbor_seq where id = p_route_customer_id;
  update public.route_customers set sequence_number = v_current_seq where id = v_neighbor_id;
end;
$$;

grant execute on function public.move_route_customer(uuid, text) to authenticated;
