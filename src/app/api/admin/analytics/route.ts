import { assertAdmin } from "@/src/lib/admin-api";
import { NextResponse, type NextRequest } from "next/server";
import { eventReport } from "@/src/lib/site-events";

export async function GET(request: NextRequest) {
  const unauthorized = await assertAdmin();
  if (unauthorized) return unauthorized;

  const asked = Number(request.nextUrl.searchParams.get("days"));
  const days = [1, 7, 30, 90, 180].includes(asked) ? asked : 30;
  try {
    return NextResponse.json({ days, ...(await eventReport(days)) });
  } catch {
    return NextResponse.json({ message: "The click stream could not be read. Check the database connection." }, { status: 500 });
  }
}
