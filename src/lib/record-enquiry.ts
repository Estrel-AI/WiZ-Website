import { track } from "@/src/lib/track";

/** Best effort: recording never blocks or changes what the visitor sees. */
export function recordEnquiry(form: "contact" | "partner", data: object, sent: boolean) {
  if (sent) track("generate_lead", { form });
  void fetch("/api/enquiries", {
    method: "POST",
    keepalive: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ form, data: { ...data, recaptcha_token: undefined }, sent }),
  }).catch(() => undefined);
}
