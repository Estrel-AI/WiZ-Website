import { NextResponse, type NextRequest } from "next/server";
import { saveAcceptance } from "@/src/lib/acceptances";

let windowStart = 0;
let inWindow = 0;

/** Write only. Records which Terms and Privacy wording applied to a sign-up or checkout. */
export async function POST(request: NextRequest) {
  const done = new NextResponse(null, { status: 204 });
  const origin = request.headers.get("origin");
  if (!origin || new URL(origin).host !== (request.headers.get("x-forwarded-host") ?? request.headers.get("host"))) return done;
  if (Date.now() - windowStart > 60_000) { windowStart = Date.now(); inWindow = 0; }
  if (++inWindow > 120) return done;
  const raw = await request.text();
  if (raw.length > 2000) return done;
  try {
    const data = JSON.parse(raw) as Record<string, unknown>;
    const text = (key: string, max: number) => String(data[key] ?? "").trim().slice(0, max);
    const event = text("event", 20);
    const email = text("email", 255);
    if (!["signup", "checkout_started"].includes(event) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return done;
    await saveAcceptance({
      event, email,
      name: text("name", 160), organisation: text("organisation", 160),
      accountType: data.accountType === "business" ? "business" : "developer",
      plan: text("plan", 100), method: text("method", 20), ticked: data.ticked === true,
    });
  } catch (error) {
    console.error("Could not record the acceptance", error instanceof Error ? error.message : error);
  }
  return done;
}
