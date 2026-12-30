import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PROVIDER_PROTECTED_PREFIXES = ["/provider"];

type CookieToSet = {
  name: string;
  value: string;
  options: CookieOptions;
};

function copyCookies(from: NextResponse, to: NextResponse) {
  from.cookies.getAll().forEach((cookie) => {
    to.cookies.set(cookie.name, cookie.value);
  });
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const isProviderProtected = PROVIDER_PROTECTED_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  );

  const isPrefetch =
    request.headers.get("next-router-prefetch") === "1" ||
    request.headers.get("purpose") === "prefetch";

  if (isPrefetch && isProviderProtected) {
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: CookieToSet[]) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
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

  if (!user && isProviderProtected) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);

    const redirectResponse = NextResponse.redirect(url);
    copyCookies(supabaseResponse, redirectResponse);
    return redirectResponse;
  }

  if (user && isProviderProtected) {
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("facility_id, membership_status")
      .eq("id", user.id)
      .maybeSingle();

    // Do not falsely revoke access on transient profile lookup failures
    if (!profileError) {
      const status = profile?.membership_status;
      if (
        status === "suspended" ||
        status === "revoked" ||
        !profile?.facility_id
      ) {
        const url = request.nextUrl.clone();
        url.pathname = "/login";
        url.searchParams.set("reason", "access_revoked");

        const redirectResponse = NextResponse.redirect(url);
        copyCookies(supabaseResponse, redirectResponse);
        return redirectResponse;
      }
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
