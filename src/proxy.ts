import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabasePublishableKey } from "@/lib/supabase/env";

export async function proxy(request: NextRequest) {
  const key = supabasePublishableKey();
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !key) return NextResponse.next();
  let response = NextResponse.next({ request });
  const client = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL, key, {
    cookies: {
      getAll() { return request.cookies.getAll(); },
      setAll(items) {
        items.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        items.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  await client.auth.getUser();
  return response;
}

export const config = { matcher: ["/dashboard/:path*", "/monitoring/:path*", "/observations/:path*", "/analytics/:path*", "/prediction/:path*", "/recommendations/:path*", "/map/:path*", "/cctv/:path*", "/users/:path*", "/settings/:path*", "/profile/:path*", "/api/:path*"] };
