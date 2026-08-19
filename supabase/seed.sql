-- ============================================================================
-- seed.sql (OPTIONAL, development only)
-- Run this AFTER the 0001-0004 migrations. It seeds product categories,
-- products, customers + addresses, and routes so the Admin UI has data to
-- show immediately.
--
-- It does NOT create any users. auth.users rows can only be created via
-- Supabase Auth (Dashboard, the app's /admin/agents "New Agent" form, or
-- supabase.auth.admin.createUser). See README.md "How to connect Supabase"
-- for creating your Admin user and promoting it with:
--   update public.profiles set role = 'ADMIN' where id = '<your-auth-user-uuid>';
--
-- Safe to re-run: uses ON CONFLICT DO NOTHING keyed on natural unique columns.
-- ============================================================================

-- Product categories
insert into public.product_categories (name, status) values
  ('Beverages', 'ACTIVE'),
  ('Snacks', 'ACTIVE'),
  ('Dairy', 'ACTIVE'),
  ('Bakery', 'ACTIVE')
on conflict (name) do nothing;

-- Products
insert into public.products (product_code, product_name, category_id, unit, barcode, status)
select v.product_code, v.product_name, c.id, v.unit, v.barcode, 'ACTIVE'
from (values
  ('PRD-0001', 'Mineral Water 1L', 'Beverages', 'BTL', '8901000000011'),
  ('PRD-0002', 'Orange Juice 1L', 'Beverages', 'BTL', '8901000000028'),
  ('PRD-0003', 'Potato Chips 150g', 'Snacks', 'PKT', '8901000000035'),
  ('PRD-0004', 'Salted Crackers 200g', 'Snacks', 'PKT', '8901000000042'),
  ('PRD-0005', 'Fresh Milk 1L', 'Dairy', 'BTL', '8901000000059'),
  ('PRD-0006', 'Butter 200g', 'Dairy', 'PKT', '8901000000066'),
  ('PRD-0007', 'White Bread', 'Bakery', 'PCS', '8901000000073'),
  ('PRD-0008', 'Brown Bread', 'Bakery', 'PCS', '8901000000080')
) as v(product_code, product_name, category_name, unit, barcode)
join public.product_categories c on c.name = v.category_name
on conflict (product_code) do nothing;

-- Customers
insert into public.customers (customer_code, customer_name, phone, credit_limit, opening_balance, status) values
  ('CUST-0001', 'Green Mart', '+91-9800000001', 50000, 1200.00, 'ACTIVE'),
  ('CUST-0002', 'City Grocers', '+91-9800000002', 30000, 0.00, 'ACTIVE'),
  ('CUST-0003', 'Sunrise Bakery', '+91-9800000003', 20000, 500.00, 'ACTIVE'),
  ('CUST-0004', 'Blue Star Store', '+91-9800000004', 40000, 0.00, 'ACTIVE'),
  ('CUST-0005', 'Metro Supermart', '+91-9800000005', 75000, 2500.00, 'ACTIVE')
on conflict (customer_code) do nothing;

-- Primary addresses
insert into public.customer_addresses (customer_id, address_line, area, city, latitude, longitude, is_primary)
select c.id, v.address_line, v.area, v.city, v.latitude, v.longitude, true
from (values
  ('CUST-0001', '12 Market Street', 'Downtown', 'Springfield', 39.781700, -89.650200),
  ('CUST-0002', '48 Elm Avenue', 'Riverside', 'Springfield', 39.790500, -89.643900),
  ('CUST-0003', '7 Baker Lane', 'Old Town', 'Springfield', 39.798200, -89.660100),
  ('CUST-0004', '221 Oak Road', 'Westside', 'Shelbyville', 39.845000, -88.795900),
  ('CUST-0005', '3 Commerce Plaza', 'Central', 'Shelbyville', 39.851200, -88.802300)
) as v(customer_code, address_line, area, city, latitude, longitude)
join public.customers c on c.customer_code = v.customer_code
on conflict do nothing;

-- Routes
insert into public.routes (route_name, description, status) values
  ('Route A - Springfield Downtown', 'Downtown and Riverside stops', 'ACTIVE'),
  ('Route B - Shelbyville Central', 'Westside and Central stops', 'ACTIVE')
on conflict (route_name) do nothing;

-- Route customer sequence: Route A gets CUST-0001..0003, Route B gets CUST-0004..0005
insert into public.route_customers (route_id, customer_id, sequence_number)
select r.id, c.id, v.sequence_number
from (values
  ('Route A - Springfield Downtown', 'CUST-0001', 1),
  ('Route A - Springfield Downtown', 'CUST-0002', 2),
  ('Route A - Springfield Downtown', 'CUST-0003', 3),
  ('Route B - Shelbyville Central', 'CUST-0004', 1),
  ('Route B - Shelbyville Central', 'CUST-0005', 2)
) as v(route_name, customer_code, sequence_number)
join public.routes r on r.route_name = v.route_name
join public.customers c on c.customer_code = v.customer_code
on conflict (route_id, customer_id) do nothing;

-- NOTE: to seed an agent + assign them to Route A, create the agent through
-- /admin/agents (or Supabase Dashboard) first, then run:
--   insert into public.agent_routes (route_id, agent_id, status)
--   select r.id, '<agent-profile-uuid>', 'ACTIVE'
--   from public.routes r where r.route_name = 'Route A - Springfield Downtown';
