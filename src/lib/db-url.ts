/**
 * pg currently treats sslmode=prefer, require and verify-ca as verify-full,
 * and warns on every cold start that a future major (pg 9 /
 * pg-connection-string 3) will give them libpq semantics instead, which do
 * not verify the server certificate.
 *
 * We depend on that verification — this is a managed database over the open
 * internet — so the connection string should say what it means. Rewriting
 * these three to verify-full changes nothing today, because that is already
 * how they behave; it keeps the guarantee when pg 9 lands, and it clears a
 * warning that is otherwise the only thing in the production logs.
 */
const ALIASED = new Set(["prefer", "require", "verify-ca"]);

export function pinSslMode(url: string): string {
  // A malformed or non-URL connection string is the pg driver's problem to
  // report, not ours to crash on.
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return url;
  }

  const mode = parsed.searchParams.get("sslmode");
  // No sslmode at all means a local socket or an unencrypted dev database;
  // forcing verification there would break it.
  if (!mode || !ALIASED.has(mode)) return url;

  parsed.searchParams.set("sslmode", "verify-full");
  return parsed.toString();
}
