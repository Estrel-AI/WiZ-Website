import { assertAdmin } from "@/src/lib/admin-api";
import { NextResponse } from "next/server";
import routes from "@/src/data/api-routes.json";
import { addColumn, describeTable, developerGuard, listTables, updateCell } from "@/src/lib/developer";

export async function GET(request: Request) {
  const unauthorized = await assertAdmin();
  if (unauthorized) return unauthorized;

  const denied = await developerGuard(request);
  if (denied) return denied;
  const params = new URL(request.url).searchParams;
  const table = params.get("table");
  if (!table) return NextResponse.json({ data: { tables: await listTables(), routes } }, { headers: { "Cache-Control": "no-store" } });
  const data = await describeTable(table, Number(params.get("page")) || 0);
  return data ? NextResponse.json({ data }, { headers: { "Cache-Control": "no-store" } }) : NextResponse.json({ message: "Unknown table." }, { status: 404 });
}

export async function POST(request: Request) {
  const unauthorized = await assertAdmin();
  if (unauthorized) return unauthorized;

  const denied = await developerGuard(request);
  if (denied) return denied;
  const body = await request.json().catch(() => null);
  try {
    if (body?.action === "update") await updateCell(String(body.table), String(body.id), String(body.column), body.value === null ? null : String(body.value));
    else if (body?.action === "add-column") await addColumn(String(body.table), String(body.name), String(body.type));
    else return NextResponse.json({ message: "Unknown action." }, { status: 400 });
    return NextResponse.json({ data: true });
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "That change was not accepted." }, { status: 400 });
  }
}
