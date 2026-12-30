/**
 * The admin sign-in cookie is signed, so it cannot be typed in by hand. Works in middleware and on the server.
 * Passwords are still checked by the utility service; nothing about them is stored here.
 */
export const SESSION_SECONDS = 60 * 60 * 8;

const secret = () => {
  const value = process.env.ADMIN_SESSION_SECRET ?? "";
  return value.length >= 32 ? value : "";
};
export const sessionsConfigured = () => Boolean(secret());

const encode = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const decode = (text: string) => Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const key = () => crypto.subtle.importKey("raw", new TextEncoder().encode(secret()), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);

export async function createSessionToken(email: string) {
  const body = encode(new TextEncoder().encode(JSON.stringify({ email, exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS })));
  const mac = await crypto.subtle.sign("HMAC", await key(), new TextEncoder().encode(body));
  return `${body}.${encode(new Uint8Array(mac))}`;
}

/** The signed-in email, or null for a missing, altered or expired cookie. */
export async function readSessionToken(token: string | undefined): Promise<string | null> {
  if (!token || !secret()) return null;
  const [body, mac, extra] = token.split(".");
  if (!body || !mac || extra !== undefined) return null;
  try {
    if (!(await crypto.subtle.verify("HMAC", await key(), decode(mac), new TextEncoder().encode(body)))) return null;
    const data = JSON.parse(new TextDecoder().decode(decode(body))) as { email?: string; exp?: number };
    return data.email && data.exp && data.exp > Date.now() / 1000 ? data.email : null;
  } catch {
    return null;
  }
}
