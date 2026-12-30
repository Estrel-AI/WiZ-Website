import { hl } from "@/src/components/website/hl";
import type { ReactNode } from "react";

/** The one header used by the inner pages, so they all open the same way. */
export default function PageHero({ eyebrow, title, text, center, tall, aside, children }: {
  eyebrow?: ReactNode; title: ReactNode; text?: ReactNode; center?: boolean; tall?: boolean; aside?: ReactNode; children?: ReactNode;
}) {
  return (
    <header className={`wz-hero wz-lightbanner wz-pagehero ${tall ? "wz-pagehero-tall" : ""} wz-edge-b`}>
      <div className={`container mx-auto px-4 sm:px-6 lg:px-8 ${aside ? "grid items-center gap-8 lg:grid-cols-[1.15fr_0.85fr]" : ""} ${center ? "text-center" : ""}`}>
        <div>
          {eyebrow ? <p className="mb-3 text-xs font-bold capitalize tracking-[0.08em] text-[var(--wz-orange)]">{eyebrow}</p> : null}
          <h1 className={`text-[var(--wz-navy)] ${center ? "mx-auto max-w-4xl" : "max-w-2xl"}`}>{typeof title === "string" ? hl(title) : title}</h1>
          {text ? <p className={`mt-3 text-sm leading-relaxed text-[var(--wz-mute)] md:text-base ${center ? "mx-auto max-w-3xl" : "max-w-2xl"}`}>{text}</p> : null}
          {children ? <div className={`mt-5 flex flex-wrap gap-3 ${center ? "justify-center" : ""}`}>{children}</div> : null}
        </div>
        {aside ? <div className="wz-pagehero-aside">{aside}</div> : null}
      </div>
    </header>
  );
}
