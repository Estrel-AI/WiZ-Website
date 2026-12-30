import { hl } from "@/src/components/website/hl";
import IconFor from "@/src/components/website/icon-for";
import connectorLogos from "@/src/data/connector-logos.json";
import type { ConnectorsContent } from "@/src/types/site";

const logos = connectorLogos as Record<string, string>;

export default function Connectors({ content }: { content: ConnectorsContent }) {
  const groups = content.groups
    .map((group) => ({ ...group, items: group.items.filter((item) => item.visible && item.name) }))
    .filter((group) => group.items.length);
  if (!content.visible || !groups.length) return null;

  return (
    <section id="connectors" className="scroll-mt-24 bg-[var(--wz-soft)] px-4 py-14 md:py-20">
      <div className="mx-auto max-w-6xl">
        <p className="wz-eyebrow text-center text-xs font-bold capitalize tracking-[0.08em]">{content.eyebrow}</p>
        <h2 className="mt-2 text-center text-[var(--wz-navy)]">{hl(content.heading)}</h2>
        <p className="mx-auto mt-3 max-w-2xl text-center text-[var(--wz-mute)]">{content.subheading}</p>
        <div className="mt-10 space-y-7">
          {groups.map((group, g) => (
            <div key={`${group.title}-${g}`}>
              <p className="mb-3 text-xs font-bold capitalize tracking-[0.14em] text-[var(--wz-mute)]">{group.title}</p>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {group.items.map((item, i) => (
                  <li key={`${item.name}-${i}`} className="flex min-w-0 items-center gap-2 rounded-xl border border-[var(--wz-line)] bg-white p-2.5 md:gap-3 md:p-3">
                    {item.image || logos[item.name.toLowerCase()] ? (
                      <img src={item.image || logos[item.name.toLowerCase()]} alt="" className="h-7 w-7 shrink-0 object-contain md:h-9 md:w-9" />
                    ) : (
                      <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--wz-tint)] text-[var(--wz-blue)]"><IconFor label={item.name} /></span>
                    )}
                    <span className="min-w-0 break-words text-xs font-semibold leading-tight text-[var(--wz-navy)] md:text-sm">{item.name}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        {content.moreLabel ? <p className="mt-6 text-center text-base font-semibold text-[var(--wz-navy)]">{content.moreLabel}</p> : null}
        <p className="mt-3 text-center text-xs text-[var(--wz-mute)]">{content.note}</p>
      </div>
    </section>
  );
}
