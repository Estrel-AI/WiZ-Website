import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/src/lib/admin-auth";
import { readSolutions, saveUseCase } from "@/src/lib/site-store";
import { SOLUTION_STATUSES, type SolutionUseCase } from "@/src/types/site";

const unauthorized = () => NextResponse.json({ message: "Unauthorized" }, { status: 401 });
const bad = (message: string) => NextResponse.json({ message }, { status: 400 });

export async function GET() {
  if (!(await isAdminAuthenticated())) return unauthorized();
  return NextResponse.json(await readSolutions());
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) return unauthorized();
  const body = (await request.json().catch(() => null)) as (SolutionUseCase & { isNew?: boolean }) | null;
  if (!body) return bad("Nothing to save.");

  const { isNew, ...item } = body;
  item.id = String(item.id ?? "").trim().toUpperCase();
  if (!/^[A-Z0-9][A-Z0-9-]{1,23}$/.test(item.id)) return bad("The ID may only contain letters, numbers and hyphens, for example BFS-051.");
  if (!item.title?.trim() || !item.dept?.trim()) return bad("Title and team are required.");
  if (!SOLUTION_STATUSES.some((s) => s.value === item.status)) return bad("Choose a status.");

  const { industries, useCases } = await readSolutions();
  if (!industries.some((i) => i.name === item.industry)) return bad("Choose an industry.");
  if (isNew && useCases.some((u) => u.id === item.id)) return bad(`${item.id} already exists. Use another ID.`);
  if (isNew) item.sortOrder = Math.max(0, ...useCases.map((u) => u.sortOrder)) + 1;

  await saveUseCase(item);
  return NextResponse.json({ data: item });
}
