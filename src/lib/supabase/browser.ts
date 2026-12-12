import { createBrowserClient } from "@supabase/ssr";
import { supabasePublishableKey } from "@/lib/supabase/env";

export function createClient() {
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, supabasePublishableKey()!);
}
