import { NextResponse } from "next/server";
import { ENQUIRY_FIELDS, saveEnquiry } from "@/src/lib/enquiries";

// Keeps a copy of Contact and Partner submissions. The forms still send to the utility service as before.
const recent = new Map<string, number[]>();

export async function POST(request: Request) {
  const who = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",").pop()?.trim() ?? "unknown";
  const now = Date.now();
  const hits = (recent.get(who) ?? []).filter((at) => now - at < 10 * 60_000);
  if (hits.length >= 5) return NextResponse.json({ message: "Too many requests" }, { status: 429 });
  if (recent.size > 5000) recent.clear();
  recent.set(who, [...hits, now]);

  const text = await request.text();
  if (text.length > 20_000) return NextResponse.json({ message: "Too large" }, { status: 413 });
  let body: { form?: string; data?: Record<string, unknown>; sent?: boolean };
  try {
    body = JSON.parse(text);
  } catch {
    return NextResponse.json({ message: "Invalid request" }, { status: 400 });
  }
  const email = String(body?.data?.email ?? "");
  if (!body?.form || !Object.hasOwn(ENQUIRY_FIELDS, body.form) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ message: "Invalid request" }, { status: 400 });
  }
  try {
    await saveEnquiry(body.form, body.data!, body.sent === true);
  } catch {
    return NextResponse.json({ message: "Could not save" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
