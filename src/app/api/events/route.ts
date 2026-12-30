import { NextResponse, type NextRequest } from "next/server";
import { EVENT_NAMES, saveEvent } from "@/src/lib/site-events";

let windowStart = 0;
let inWindow = 0;

export async function POST(request: NextRequest) {
  const done = new NextResponse(null, { status: 204 });
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== (request.headers.get("x-forwarded-host") ?? request.headers.get("host"))) return done;
  // A simple ceiling so the table cannot be flooded.
  if (Date.now() - windowStart > 60_000) { windowStart = Date.now(); inWindow = 0; }
  if (++inWindow > 3000) return done;
  const raw = await request.text();
  if (raw.length > 1000) return done;
  try {
    const data = JSON.parse(raw) as Record<string, unknown>;
    const text = (key: string, max: number) => {
      const value = String(data[key] ?? "").slice(0, max);
      return value.includes("@") ? "" : value;
    };
    const name = text("name", 32);
    const session = text("session", 16);
    if (!EVENT_NAMES.includes(name) || !/^[a-z0-9]{8,16}$/.test(session)) return done;
    await saveEvent({ name, session, path: text("path", 160), label: text("label", 80), target: text("target", 160), device: data.device === "phone" ? "phone" : "desktop" });
  } catch {
    // Measurement must never disturb the visitor.
  }
  return done;
}
