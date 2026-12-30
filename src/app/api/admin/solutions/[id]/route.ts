import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/src/lib/admin-auth";
import { deleteUseCase } from "@/src/lib/site-store";

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminAuthenticated())) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  await deleteUseCase((await params).id);
  return NextResponse.json({ ok: true });
}
