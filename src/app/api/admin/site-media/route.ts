import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/src/lib/admin-auth";
import { SHOWCASE_DIR, SHOWCASE_TYPES } from "@/src/lib/showcase-media";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  const file = (await request.formData().catch(() => null))?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ message: "Choose a file of 20 MB or less." }, { status: 400 });

  const extension = Object.keys(SHOWCASE_TYPES).find((key) => SHOWCASE_TYPES[key] === file.type);
  if (!extension) return NextResponse.json({ message: "Use a JPG, PNG, WEBP or GIF image, or an MP4 or WEBM video." }, { status: 400 });
  const limit = file.type.startsWith("video/") ? 20 : 5;
  if (file.size > limit * 1024 * 1024) return NextResponse.json({ message: `The file must be ${limit} MB or less.` }, { status: 400 });

  const name = `${randomUUID()}${extension}`;
  await mkdir(SHOWCASE_DIR, { recursive: true });
  await writeFile(path.join(SHOWCASE_DIR, name), Buffer.from(await file.arrayBuffer()));
  return NextResponse.json({ url: `/showcase-media/${name}` });
}
