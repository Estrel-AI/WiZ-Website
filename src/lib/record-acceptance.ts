type Acceptance = {
  event: "signup" | "checkout_started";
  email: string;
  name?: string;
  organisation?: string;
  accountType: "developer" | "business";
  plan: string;
  method: string;
  /** True only where the visitor ticked the Terms and Privacy box. */
  ticked: boolean;
};

/** Best effort: recording never blocks or changes sign-up or checkout. */
export function recordAcceptance(data: Acceptance) {
  void fetch("/api/acceptances", {
    method: "POST",
    keepalive: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  }).catch(() => undefined);
}
