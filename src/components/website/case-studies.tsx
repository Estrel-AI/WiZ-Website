import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { SolutionUseCase } from "@/src/types/site";

export default function CaseStudies({ items, action }: { items: SolutionUseCase[]; action: string }) {
  return (
    <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {items.map((u) => {
        const story = u.featured!;
        return (
          <article key={u.id} className="wz-frost wz-lift relative flex flex-col overflow-hidden rounded-2xl p-6">
            <p className="text-xs font-semibold text-[var(--wz-blue2)]">{story.label}</p>
            <strong className="wz-title wz-grad-text mt-3 text-2xl font-extrabold leading-tight">{story.headline}</strong>
            <h3 className="mt-2 flex-1 text-base font-bold text-[var(--wz-navy)]">{story.title}</h3>
            <Link href={`/solutions#run-${u.id}`} className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[var(--wz-blue)] after:absolute after:inset-0 hover:underline">{action}<ArrowRight className="h-4 w-4" /></Link>
          </article>
        );
      })}
    </div>
  );
}
