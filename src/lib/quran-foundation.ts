/**
 * Server-side client for the Quran Foundation Content API (docs/SOURCES.md §1.4).
 * Their terms: fetch on the server, cache for at most 7 days, never commit the data to git.
 * Credentials: QF_CLIENT_ID / QF_CLIENT_SECRET (production) in the environment.
 */
const TOKEN_URL = "https://oauth2.quran.foundation/oauth2/token";
const API = "https://apis.quran.foundation/content/api/v4";

let token: { value: string; expires: number } | null = null;

async function getToken(scope: string): Promise<string> {
  if (token && token.expires > Date.now() + 60_000) return token.value;
  const id = process.env.QF_CLIENT_ID;
  const secret = process.env.QF_CLIENT_SECRET;
  if (!id || !secret) throw new Error("Quran Foundation credentials are not set");
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ grant_type: "client_credentials", scope }),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Quran Foundation token: ${res.status}`);
  const data = (await res.json()) as { access_token: string; expires_in: number };
  token = { value: data.access_token, expires: Date.now() + data.expires_in * 1000 };
  return token.value;
}

export async function qfGet<T>(path: string, scope: string): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    headers: { "x-auth-token": await getToken(scope), "x-client-id": process.env.QF_CLIENT_ID! },
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`Quran Foundation ${path}: ${res.status}`);
  return (await res.json()) as T;
}
