import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/src/lib/admin-auth";
import { DATA_TABLES, importCsv } from "@/src/lib/site-data";

type Context = { params: Promise<{ table: string }> };

async function guard(context: Context) {
  if (!(await isAdminAuthenticated())) return { error: NextResponse.json({ message: "Unauthorized" }, { status: 401 }) };
  const { table } = await context.params;
  if (!Object.hasOwn(DATA_TABLES, table)) return { error: NextResponse.json({ message: "Unknown table." }, { status: 404 }) };
  return { table: table as keyof typeof DATA_TABLES };
}

export async function GET(_request: Request, context: Context) {
  const { table, error } = await guard(context);
  if (error) return error;
  return new Response(await DATA_TABLES[table].export(), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="wiiz-${table}.csv"`, "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request, context: Context) {
  const { table, error } = await guard(context);
  if (error) return error;
  const file = (await request.formData().catch(() => null))?.get("file");
  if (!(file instanceof File) || file.size > 5 * 1024 * 1024) return NextResponse.json({ message: "Choose a CSV file of 5 MB or less." }, { status: 400 });
  try {
    const result = await importCsv(table, await file.text());
    if ("errors" in result && result.errors) return NextResponse.json({ message: `Nothing was changed. ${result.errors.slice(0, 5).join(" ")}` }, { status: 400 });
    return NextResponse.json({ data: result });
  } catch (cause) {
    return NextResponse.json({ message: cause instanceof Error ? cause.message : "The file could not be read." }, { status: 400 });
  }
}
