import { assertAdmin } from "@/src/lib/admin-api";
import { NextResponse } from "next/server";
import { developerGuard } from "@/src/lib/developer";
import { ENQUIRY_STATUSES, listEnquiries, updateEnquiry } from "@/src/lib/enquiries";

export const dynamic = "force-dynamic";

// Holds personal details, so it needs the second key as well as the admin sign-in.
export async function GET(request: Request) {
  const unauthorized = await assertAdmin();
  if (unauthorized) return unauthorized;

  const denied = await developerGuard(request);
  if (denied) return denied;
  return NextResponse.json({ items: await listEnquiries() }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request: Request) {
  const unauthorized = await assertAdmin();
  if (unauthorized) return unauthorized;

  const denied = await developerGuard(request);
  if (denied) return denied;
  const body = (await request.json().catch(() => null)) as { id?: number; status?: string; note?: string } | null;
  if (!body || !Number.isInteger(body.id) || !ENQUIRY_STATUSES.includes(body.status ?? "")) {
    return NextResponse.json({ message: "Invalid request" }, { status: 400 });
  }
  await updateEnquiry(body.id!, body.status!, String(body.note ?? ""));
  return NextResponse.json({ ok: true });
}
