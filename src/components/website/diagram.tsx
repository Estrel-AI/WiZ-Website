import { T } from "@/src/components/website/site-text";

/** A wide picture that stays readable on phones: it scrolls sideways and opens full size. */
export default function Diagram({ src, alt, minWidth }: { src: string; alt: string; minWidth?: string }) {
  if (!src) return null;
  return (
    <figure>
      <div className="overflow-x-auto">
        <a href={src} target="_blank" rel="noopener noreferrer" className={`block ${minWidth ? `${minWidth} md:min-w-0` : ""}`}>
          <img src={src} alt={alt} className="h-auto w-full" />
        </a>
      </div>
      {minWidth ? (
        <figcaption className="mt-2 text-center text-xs text-[var(--wz-mute)] md:hidden">
          <T k="diagram.hint" d="Swipe to see more. Tap to open full size." />
        </figcaption>
      ) : null}
    </figure>
  );
}
