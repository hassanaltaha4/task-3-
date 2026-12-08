import "server-only";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { createClient as createPlainClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { env, isSupabaseConfigured } from "../env";

/** Client bound to the signed-in user's session (respects row level security). */
export function createClient() {
  if (!isSupabaseConfigured) throw new Error("Supabase is not configured");
  const cookieStore = cookies();
  return createServerClient(env.supabaseUrl, env.supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(list: { name: string; value: string; options?: CookieOptions }[]) {
        try {
          list.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a Server Component: the middleware refreshes the session instead.
        }
      },
    },
  });
}

/** Anonymous client for public, cacheable reads. */
export function createPublicClient() {
  return createPlainClient(env.supabaseUrl, env.supabaseAnonKey, { auth: { persistSession: false } });
}

/** Service-role client. Bypasses RLS — server-side use only (webhooks, notifications). */
export function createAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!isSupabaseConfigured || !key) return null;
  return createPlainClient(env.supabaseUrl, key, { auth: { persistSession: false } });
}
