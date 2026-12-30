import { assertAdmin } from "@/src/lib/admin-api";
import { NextResponse, type NextRequest } from "next/server";
import { listAcceptances, readPolicyVersion } from "@/src/lib/acceptances";

export async function GET(request: NextRequest) {
  const unauthorized = await assertAdmin();
  if (unauthorized) return unauthorized;

  const version = request.nextUrl.searchParams.get("version");
  if (version) {
    const found = /^[a-f0-9]{64}$/.test(version) ? await readPolicyVersion(version) : undefined;
    if (!found) return NextResponse.json({ success: false, message: "Version not found." }, { status: 404 });
    return new NextResponse(`${found.title}\nLast updated: ${found.last_updated}\nFingerprint: ${version}\n\n${found.content}`, {
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
  return NextResponse.json({ success: true, data: await listAcceptances() });
}
