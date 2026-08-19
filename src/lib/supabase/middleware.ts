import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/lib/types/database.types";
import { APP_ROUTES } from "@/lib/constants";

/**
 * Refreshes the Supabase auth session on every request and enforces
 * role-based route protection for /admin and /agent. Called from the root
 * src/middleware.ts.
 */
export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const isAdminPath = pathname.startsWith("/admin");
  const isAgentPath = pathname.startsWith("/agent");

  if (!user && (isAdminPath || isAgentPath)) {
    const url = request.nextUrl.clone();
    url.pathname = APP_ROUTES.login;
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (user && (isAdminPath || isAgentPath)) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role, status")
      .eq("id", user.id)
      .single();

    if (!profile || profile.status !== "ACTIVE") {
      const url = request.nextUrl.clone();
      url.pathname = APP_ROUTES.login;
      url.searchParams.set("error", "account_disabled");
      return NextResponse.redirect(url);
    }

    if (isAdminPath && profile.role !== "ADMIN") {
      const url = request.nextUrl.clone();
      url.pathname = APP_ROUTES.agentRoute;
      return NextResponse.redirect(url);
    }

    if (isAgentPath && profile.role !== "AGENT") {
      const url = request.nextUrl.clone();
      url.pathname = APP_ROUTES.adminDashboard;
      return NextResponse.redirect(url);
    }
  }

  if (user && pathname === APP_ROUTES.login) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
