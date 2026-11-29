import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** Whether this build has the Supabase keys (safe to read during server rendering too). */
export const authEnabled = Boolean(url && key);

/**
 * The browser's Supabase client, or null when the project keys aren't set (e.g. a deployment without its
 * environment variables), so account features hide instead of crashing the page.
 * The session is kept in cookies, which the auth callback route can also read.
 */
export function getSupabase(): SupabaseClient | null {
  if (!url || !key) return null;
  return createBrowserClient(url, key); // a singleton in the browser
}

/** Where account emails and Google send people back to, on whichever host the site is running. */
export function authCallbackUrl(next: string): string {
  return `${window.location.origin}/api/auth/callback?next=${encodeURIComponent(next)}`;
}
