import { readFile } from "node:fs/promises";
import path from "node:path";
import { SHOWCASE_DIR, SHOWCASE_TYPES } from "@/src/lib/showcase-media";

export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const type = SHOWCASE_TYPES[path.extname(name)];
  const file = type && /^[a-f0-9-]+\.[a-z0-9]+$/.test(name) ? await readFile(path.join(SHOWCASE_DIR, name)).catch(() => null) : null;
  if (!file) return new Response("Not found", { status: 404 });

  const headers: Record<string, string> = { "Content-Type": type, "Accept-Ranges": "bytes", "Cache-Control": "public, max-age=86400" };
  // Safari only plays video when the server answers range requests.
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? "");
  if (range && (range[1] || range[2])) {
    const start = range[1] ? Number(range[1]) : Math.max(0, file.length - Number(range[2]));
    const end = range[1] && range[2] ? Math.min(Number(range[2]), file.length - 1) : file.length - 1;
    if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${file.length}` } });
    headers["Content-Range"] = `bytes ${start}-${end}/${file.length}`;
    return new Response(new Uint8Array(file.subarray(start, end + 1)), { status: 206, headers });
  }
  return new Response(new Uint8Array(file), { headers });
}
