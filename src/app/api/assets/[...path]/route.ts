import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path: pathSegments } = await params;
  const root = path.join(process.cwd(), "assets");
  const assetPath = path.resolve(root, ...pathSegments);
  // Never serve anything outside the assets folder, or hidden files.
  const inside = path.relative(root, assetPath);
  if (!inside || path.isAbsolute(inside) || inside.split(path.sep).some((part) => part.startsWith("."))) {
    return NextResponse.json({ message: "Asset not found" }, { status: 404 });
  }

  try {
    const fileBuffer = await readFile(assetPath);

    // Simple MIME type detection based on extension
    const ext = path.extname(assetPath).toLowerCase();
    const mimeTypes: Record<string, string> = {
      ".png": "image/png",
      ".jpg": "image/jpeg",
      ".jpeg": "image/jpeg",
      ".webp": "image/webp",
      ".svg": "image/svg+xml",
      ".ico": "image/x-icon",
      ".json": "application/json",
      ".mp4": "video/mp4",
    };
    const contentType = mimeTypes[ext] || "application/octet-stream";

    return new Response(fileBuffer, {
      headers: {
        "Content-Type": contentType,
        // An uploaded SVG must never run script.
        ...(ext === ".svg" ? { "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox" } : {}),
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (error) {
    return NextResponse.json({ message: "Asset not found" }, { status: 404 });
  }
}
