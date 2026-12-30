import { parseCookieConsent, COOKIE_CONSENT_STORAGE_KEY, COOKIE_CONSENT_VERSION } from "@/src/lib/cookie-consent";

type Params = Record<string, unknown>;

/** Keeps our own copy of an event for the CMS Click Stream, only after analytics cookies are accepted. */
export function record(name: string, params: Params = {}) {
  if (typeof window === "undefined") return;
  try {
    const consent = parseCookieConsent(window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY));
    if (consent?.version !== COOKIE_CONSENT_VERSION || consent.decision !== "accepted") return;
    let session = window.sessionStorage.getItem("wz_session");
    if (!session) {
      session = Array.from(crypto.getRandomValues(new Uint8Array(8)), (n) => n.toString(16).padStart(2, "0")).join("");
      window.sessionStorage.setItem("wz_session", session);
    }
    const label = name === "scroll_depth" ? params.percent : params.label ?? params.button_text ?? params.account_type ?? params.form_name ?? "";
    navigator.sendBeacon("/api/events", JSON.stringify({
      name,
      session,
      path: String(params.page_path ?? window.location.pathname),
      label: String(label ?? ""),
      target: String(params.link_url ?? ""),
      device: window.innerWidth < 760 ? "phone" : "desktop",
    }));
  } catch {
    // Storage may be blocked; the visit carries on without it.
  }
}

/** Sends a Google Analytics event. Never pass names, emails or phone numbers. */
export function track(name: string, params: Record<string, string | number> = {}) {
  if (typeof window === "undefined") return;
  (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag?.("event", name, params);
  record(name, params);
}
