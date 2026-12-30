import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/src/lib/admin-auth";
import { isSettingKey, readSetting, resetSetting, writeSetting } from "@/src/lib/site-store";
import { isSafeContent } from "@/src/lib/site-validate";

type Context = { params: Promise<{ key: string }> };

async function guard(context: Context) {
  if (!(await isAdminAuthenticated())) return { error: NextResponse.json({ message: "Unauthorized" }, { status: 401 }) };
  const { key } = await context.params;
  if (!isSettingKey(key)) return { error: NextResponse.json({ message: "Unknown setting." }, { status: 404 }) };
  return { key };
}

export async function GET(_request: Request, context: Context) {
  const { key, error } = await guard(context);
  if (error) return error;
  return NextResponse.json({ data: await readSetting(key) });
}

export async function PUT(request: Request, context: Context) {
  const { key, error } = await guard(context);
  if (error) return error;
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || !isSafeContent(body)) {
    return NextResponse.json({ message: "Check the links: use a page path such as /pricing, or a full https:// address." }, { status: 400 });
  }
  await writeSetting(key, body);
  return NextResponse.json({ data: await readSetting(key) });
}

export async function DELETE(_request: Request, context: Context) {
  const { key, error } = await guard(context);
  if (error) return error;
  await resetSetting(key);
  return NextResponse.json({ data: await readSetting(key) });
}
