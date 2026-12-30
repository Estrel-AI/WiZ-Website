import { NextResponse } from "next/server";
import { testMysqlConnection } from "@/src/lib/mysql";

export const runtime = "nodejs";

export async function GET() {
  try {
    await testMysqlConnection();
    return NextResponse.json({ ok: true, driver: "mysql2" });
  } catch (error) {
    console.error("Database health check failed", error instanceof Error ? error.message : error);
    return NextResponse.json({ ok: false, message: "Unable to connect to MySQL." }, { status: 500 });
  }
}
