import { hl } from "@/src/components/website/hl";
import Architecture from "@/src/components/website/architecture";
import type { PlatformContent } from "@/src/types/site";

export default function PlatformBriefing({ content }: { content: PlatformContent }) {
  const { architecture } = content;
  return (
    <>
      {architecture.visible ? (
        <section id="architecture" className="scroll-mt-24 border-t border-[var(--wz-line)] bg-white px-4 py-14 md:py-20">
          <div className="mx-auto max-w-3xl text-center">
            <p className="wz-eyebrow text-xs font-bold capitalize tracking-[0.08em]">{architecture.eyebrow}</p>
            <h2 className="mt-2 text-[var(--wz-navy)]">{hl(architecture.heading)}</h2>
            {architecture.subheading ? <p className="mt-3 text-[var(--wz-mute)]">{architecture.subheading}</p> : null}
          </div>
          <Architecture stack={architecture.stack} />
        </section>
      ) : null}
    </>
  );
}
