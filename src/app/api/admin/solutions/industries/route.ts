import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/src/lib/admin-auth";
import { readSolutions, saveIndustries } from "@/src/lib/site-store";
import type { SolutionIndustry } from "@/src/types/site";

export async function PUT(request: Request) {
  if (!(await isAdminAuthenticated())) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { industries?: (SolutionIndustry & { previousName?: string })[] } | null;
  const items = body?.industries?.map((i) => ({ ...i, name: i.name.trim() }));
  if (!items?.length || items.some((i) => !i.name) || new Set(items.map((i) => i.name)).size !== items.length) {
    return NextResponse.json({ message: "Every industry needs its own name." }, { status: 400 });
  }
  try {
    await saveIndustries(items);
  } catch (error) {
    if (error instanceof RangeError) return NextResponse.json({ message: error.message }, { status: 400 });
    throw error;
  }
  return NextResponse.json(await readSolutions());
}
