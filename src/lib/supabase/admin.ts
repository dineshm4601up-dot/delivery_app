import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/types/database.types";

/**
 * Service-role Supabase client. BYPASSES ROW LEVEL SECURITY entirely.
 *
 * `import "server-only"` makes any accidental import from client code a
 * build-time error. Use this ONLY inside Server Actions (src/lib/actions),
 * and only for operations that genuinely require elevated privileges - in
 * this app, that is exclusively `auth.admin.createUser` when an admin
 * creates a new Field Agent from /admin/agents. Never use it for reads or
 * writes that a normal authenticated request could perform under RLS.
 */
export function createAdminClient() {
  return createSupabaseClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}
