import { readPublicSetting, readPublicSolutions } from "@/src/lib/site-store";
import { renderSolutions } from "@/src/lib/solutions-render";

export const dynamic = "force-dynamic";

export async function GET() {
  const [{ industries, useCases }, brand] = await Promise.all([readPublicSolutions(), readPublicSetting("brand")]);
  return new Response(renderSolutions(industries, useCases, brand, await readPublicSetting("text")), {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
}
