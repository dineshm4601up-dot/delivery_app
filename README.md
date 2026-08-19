# Delivery & Collection Management System — Part 1

Admin + Field Agent portal built with Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui and Supabase.

**Scope note:** this is Part 1 only — authentication, role-based access, and Admin management of Customers, Products, Agents and Routes (including route-customer sequencing and agent assignment), plus read-only Field Agent views. Delivery execution, returns, offline sync and GPS tracking are **not** implemented yet, but the schema and code structure are designed not to require breaking changes when those are added later.

---

## 1. Folder structure

```
delivery_app/
  supabase/
    migrations/
      0001_extensions.sql
      0002_schema.sql              # tables, FKs, indexes, constraints
      0003_functions_triggers.sql  # updated_at, handle_new_user, is_admin(), agent-role guard
      0004_rls_policies.sql        # Row Level Security for every table
      0005_route_sequence_rpc.sql  # move_route_customer() RPC used by the reorder buttons
    seed.sql                       # optional dev seed data
  src/
    proxy.ts                       # Next.js 16 "proxy" (middleware) - session refresh + route guard
    app/
      login/page.tsx
      forgot-password/page.tsx
      update-password/page.tsx
      page.tsx                     # redirects to /admin/dashboard or /agent/route by role
      admin/
        layout.tsx                 # sidebar/topbar shell + server-side ADMIN guard
        dashboard/page.tsx
        customers/{page.tsx, new/page.tsx, [id]/page.tsx}
        products/{page.tsx, new/page.tsx, [id]/page.tsx}
        agents/{page.tsx, new/page.tsx, [id]/page.tsx}
        routes/{page.tsx, new/page.tsx, [id]/page.tsx}   # [id] = assignment workspace
      agent/
        layout.tsx                 # mobile-first shell + server-side AGENT guard
        route/page.tsx
        customers/[id]/page.tsx
    components/
      ui/            # shadcn/ui primitives (button, input, select, dialog, table, card, ...)
      layout/         # AdminSidebar, AdminTopbar, SignOutButton
      shared/         # DataTable, StatusBadge, SearchInput, ConfirmDialog, PageHeader, EmptyState, StatCard, FormField
      auth/           # LoginForm, ForgotPasswordForm, UpdatePasswordForm
      customers/      # CustomerForm, CustomerFilters, CustomerStatusToggle
      products/       # ProductForm, ProductFilters, CategoryQuickAdd, ProductStatusToggle
      agents/         # CreateAgentForm, EditAgentForm, AgentFilters, AgentStatusToggle
      routes/         # RouteForm, RouteFilters, AgentAssignSelect, RouteCustomerList, AddRouteCustomerDialog, RouteStatusToggle
    lib/
      supabase/{client.ts, server.ts, middleware.ts, admin.ts}
      queries/{customers,products,agents,routes,dashboard,profile}.ts   # read-only DB access, used by Server Components
      actions/{customers,products,agents,routes,types}.ts               # "use server" mutations, used by forms
      validations/{customer,product,agent,route,auth}.ts                # zod schemas (shared by forms + actions)
      types/{database.types.ts, domain.ts}
      constants.ts
      utils.ts
  .env.local.example
```

Database logic never lives inside a component: pages call functions in `lib/queries/*` to read data and forms call `lib/actions/*` (Server Actions) to write data. Every mutation re-validates input with the same zod schema the form uses.

> Note on `proxy.ts`: Next.js 16 renamed the `middleware.ts` convention to `proxy.ts` (same mechanism — runs on every matched request, refreshes the Supabase session, and redirects based on auth/role). The file is `src/proxy.ts`.

---

## 2. Database ER relationship explanation

- **`profiles`** has a 1:1 relationship with `auth.users` (`profiles.id` is both the primary key and a foreign key to `auth.users.id`, `on delete cascade`). It carries `role` (`ADMIN` | `AGENT`), `full_name`, `phone`, `employee_code` and `status`. A trigger on `auth.users` (`handle_new_user`) automatically inserts this row whenever a new auth user is created, defaulting `role` to `AGENT`.
- **`customers` → `customer_addresses`** is 1-to-many. Customer master data (code, name, phone, credit limit, opening balance, status) is separated from address/geo data. A partial unique index guarantees exactly one `is_primary = true` address per customer. This keeps Part 1's "one address per customer" UI simple while letting Part 2 (delivery, multiple drop points) add more addresses without a schema change.
- **`product_categories` → `products`** is 1-to-many via `products.category_id` (nullable, `on delete set null` so removing a category doesn't delete products).
- **`routes` → `route_customers` → `customers`** is the ordered stop list for a route. `route_customers` stores `sequence_number`, unique per route, which defines visit order. Reordering (the Up/Down buttons) swaps two rows' `sequence_number` values via the `move_route_customer` SQL function, inside one transaction, so the "two rows can't share a sequence number" constraint is never violated mid-operation.
- **`routes` → `agent_routes` → `profiles`** models agent assignment as a history table rather than a plain `agent_id` column on `routes`. A partial unique index allows only one `status = 'ACTIVE'` row per route at a time, so a route always has at most one *current* agent, while past assignments remain in the table. A trigger enforces that `agent_routes.agent_id` always points at a profile with `role = 'AGENT'`.

Every table has a UUID primary key (`gen_random_uuid()`), `created_at`/`updated_at` timestamps (auto-maintained by a trigger), a `status` column where relevant, foreign keys with `on delete cascade` for dependent child rows, and indexes on foreign keys and commonly filtered columns (`status`, `area`, `city`, `customer_code`, `product_code`, `employee_code`).

---

## 3. SQL migration files

Located in `supabase/migrations/`, meant to be run **in order** by pasting into the Supabase Dashboard's SQL Editor (Project → SQL Editor → New query):

1. `0001_extensions.sql` — enables `pgcrypto` (for `gen_random_uuid()`).
2. `0002_schema.sql` — all 8 tables, foreign keys, indexes, check/unique constraints.
3. `0003_functions_triggers.sql` — `updated_at` maintenance, `handle_new_user()` (auth.users → profiles), `is_admin()` helper, agent-role guard trigger.
4. `0004_rls_policies.sql` — Row Level Security, enabled and policied for every table.
5. `0005_route_sequence_rpc.sql` — `move_route_customer()` RPC for reordering route stops.

Optional: `supabase/seed.sql` — sample categories, products, customers, addresses and routes for local development. Safe to re-run (uses `on conflict do nothing`). It does **not** create any users (see "How to connect Supabase" below for that).

---

## 4. RLS policies (summary)

- **ADMIN** (checked via `public.is_admin()`, a `security definer` function so the check doesn't recurse into RLS on `profiles`): full `SELECT`/`INSERT`/`UPDATE`/`DELETE` on every Part 1 table.
- **AGENT**: read-only, and only within scope:
  - their own `profiles` row (`id = auth.uid()`)
  - `routes` they are currently (`ACTIVE`) assigned to via `agent_routes`
  - `route_customers`, `customers`, `customer_addresses` reachable through those routes
  - their own `agent_routes` rows
  - **no** access to `products` / `product_categories` (not part of the Field Agent's Part 1 capability list)

---

## 5. Environment variables

Copy `.env.local.example` to `.env.local` and fill in your Supabase project's values (Project Settings → API):

| Variable | Where used | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | browser + server | Safe to expose |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | browser + server | Safe to expose, subject to RLS |
| `SUPABASE_SERVICE_ROLE_KEY` | `src/lib/supabase/admin.ts` only | **Server-only secret.** Bypasses RLS. Never referenced from a `"use client"` file. Used solely to create an agent's `auth.users` account from `/admin/agents`. |

---

## 6. Authentication implementation

- Supabase Auth (`auth.users`) is the only source of credentials — there is no custom password table.
- `src/lib/supabase/client.ts` / `server.ts` create RLS-scoped Supabase clients for the browser and for Server Components/Actions, using `@supabase/ssr` so the session lives in cookies.
- `src/proxy.ts` (+ `src/lib/supabase/middleware.ts`) runs on every request: refreshes the session, redirects unauthenticated users to `/login`, and redirects users to `/admin/*` or `/agent/*` based on their `profiles.role` (an ADMIN hitting `/agent/...` is bounced to the dashboard, and vice versa). It also signs out anyone whose profile `status` is `INACTIVE`.
- `/login`, `/forgot-password`, `/update-password` implement sign-in, password-reset email request, and the reset-confirmation form (Supabase's recovery-token flow).
- Field Agent accounts are created from `/admin/agents` via a Server Action that uses the **service-role** client to call `auth.admin.createUser(...)` with a generated temporary password, shown once to the admin. The corresponding `profiles` row is created automatically by the `handle_new_user` trigger; the Server Action then fills in `employee_code`/`phone`/`status` using the **admin's own session** (not the service-role client), so that update still goes through normal RLS.

---

## 7. Admin pages

`/admin/dashboard`, `/admin/customers` (+ `new`, `[id]`), `/admin/products` (+ `new`, `[id]`), `/admin/agents` (+ `new`, `[id]`), `/admin/routes` (+ `new`, `[id]`). The `[id]` route pages double as both the "view" and "edit" screens, with a status badge and Activate/Deactivate action in the header. `/admin/routes/[id]` is the assignment workspace: agent select/assign/unassign, and an ordered customer list with Add/Remove/Move-up/Move-down.

## 8. Agent pages

`/agent/route` — the agent's currently assigned route as an ordered, tappable stop list (or an empty state if unassigned). `/agent/customers/[id]` — read-only customer detail (contact, address, credit limit, opening balance). Both rely entirely on RLS to scope data — the queries are the same functions used by the Admin pages, but Postgres only returns rows the signed-in agent is allowed to see.

## 9. Components created

See the folder structure above (`src/components/{ui,layout,shared,auth,customers,products,agents,routes}`). Notably reusable, cross-module pieces: `DataTable` (client-side paginated table used by all four admin list pages), `StatusBadge`, `ConfirmDialog`, `SearchInput`, `PageHeader`, `EmptyState`, `FormField`.

---

## 10. How to run locally

```bash
npm install
cp .env.local.example .env.local   # then fill in your Supabase values
npm run dev
```

Visit `http://localhost:3000`. Type-check with `npx tsc --noEmit`, lint with `npm run lint`, production build with `npm run build`.

## 11. How to connect Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. In the SQL Editor, run the files in `supabase/migrations/` **in order** (0001 → 0005). Optionally run `supabase/seed.sql` afterwards for sample data.
3. Copy your Project URL, anon key and service-role key (Project Settings → API) into `.env.local`.
4. Create your Admin user: Authentication → Users → Add User (email + password). This automatically gets a `profiles` row via the `handle_new_user` trigger, defaulted to `role = 'AGENT'`.
5. Promote it to Admin by running in the SQL Editor:
   ```sql
   update public.profiles set role = 'ADMIN' where id = '<that user's UUID>';
   ```
6. Sign in at `/login` with that email/password — you'll land on `/admin/dashboard`.
7. Create Field Agents from `/admin/agents/new` — this creates their `auth.users` account and profile for you and shows a one-time temporary password to share with them.

## 12. Testing checklist

**Auth & access**
- [ ] Sign in as Admin → redirected to `/admin/dashboard`.
- [ ] Sign in as Agent → redirected to `/agent/route`.
- [ ] Admin visiting `/agent/route` is redirected to the dashboard; Agent visiting `/admin/*` is redirected to their route.
- [ ] Signed-out user visiting any `/admin/*` or `/agent/*` URL is redirected to `/login?next=...` and lands back there after signing in.
- [ ] Deactivating a user's profile (`status = 'INACTIVE'`) signs them out on next request.
- [ ] "Forgot password" email arrives and the link lands on `/update-password`, which lets the user set a new password and then sign in with it.

**RLS boundaries** (verify directly against Supabase, not just through the UI)
- [ ] An Agent's `anon`+session client can `select` only their own `profiles` row, their assigned route(s), and customers/addresses on those routes — attempts to read other rows return zero rows, not an error.
- [ ] An Agent cannot `insert`/`update`/`delete` any table (all Agent policies are `SELECT`-only).
- [ ] An Agent has no access to `products` or `product_categories`.
- [ ] Admin can read/write every table.

**Customers**
- [ ] Create, edit, search (name/code/phone), filter by status, activate/deactivate.
- [ ] Address fields (line/area/city/lat/lng) save and reload correctly; editing keeps a single primary address per customer.

**Products**
- [ ] Create, edit, search, filter by status and category, activate/deactivate.
- [ ] Create a new category inline from the product form and select it immediately.

**Agents**
- [ ] Create an agent (temporary password shown once), sign in as that agent successfully.
- [ ] Edit agent details, activate/deactivate, and confirm a deactivated agent can no longer sign in.

**Routes**
- [ ] Create/edit a route, activate/deactivate.
- [ ] Add and remove customers from a route; sequence numbers stay correct after removal.
- [ ] Reorder stops with the Up/Down buttons and confirm the new order persists and matches what the assigned Agent sees on `/agent/route`.
- [ ] Assign an agent, change the assigned agent, and unassign — confirm only one agent is ever "current" for a route.

**Dashboard**
- [ ] Total Customers / Total Agents / Active Routes counts match the underlying tables.
- [ ] "Today's Assigned Customers" matches the distinct customers on routes that are both Active and have an Active agent assignment.

**Responsive**
- [ ] Admin shell collapses to a slide-out menu below the `md` breakpoint; tables scroll horizontally instead of overflowing the page.
- [ ] Agent pages are usable one-handed on a phone-sized viewport (large tap targets, no horizontal scroll).

---

**Part 2 (Delivery, Returns, Offline Sync, GPS tracking) is out of scope and has not been started.**
