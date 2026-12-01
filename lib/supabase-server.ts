import { createClient, type SupabaseClient } from "@supabase/supabase-js";

function isValidValue(val: string | undefined, placeholder: string): boolean {
  return Boolean(val && val.trim().length > 0 && !val.includes(placeholder));
}

export function isServerSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return Boolean(
    url &&
      url.startsWith("http") &&
      !url.includes("your-project-id") &&
      (isValidValue(service, "your-service-role-key") ||
        isValidValue(anon, "your-supabase-anon-key")),
  );
}

export function hasServiceRoleKey(): boolean {
  return isValidValue(
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    "your-service-role-key",
  );
}

/**
 * Server-side Supabase client for Next.js Route Handlers.
 * Prefers SUPABASE_SERVICE_ROLE_KEY when set (for locked-down RLS),
 * and falls back to NEXT_PUBLIC_SUPABASE_ANON_KEY otherwise.
 */
export function getServerSupabase(): SupabaseClient | null {
  if (!isServerSupabaseConfigured()) return null;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = hasServiceRoleKey()
    ? process.env.SUPABASE_SERVICE_ROLE_KEY!
    : process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
