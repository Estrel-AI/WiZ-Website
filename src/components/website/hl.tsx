import { Fragment, type ReactNode } from "react";

/** The name "WiiZ" is never coloured in text: it keeps the colour of its sentence. Only the logo is multi-colour. */
function paint(text: string): ReactNode {
  return text.split(/(WiiZ)/).map((part, i) => part === "WiiZ" || !part.trim()
    ? <Fragment key={i}>{part}</Fragment>
    : <span key={i} className="wz-hl">{part}</span>);
}

/** Colours the key words of a heading with the WiiZ symbol colours. In the CMS, *stars* pick the words; otherwise the last ones. */
export function hl(text: string) {
  const marked = text.match(/^(.*?)\*([^*]+)\*(.*)$/);
  if (marked) return <>{marked[1]}{paint(marked[2])}{marked[3]}</>;
  const words = text.trim().split(/\s+/);
  const count = words.length;
  if (count < 2) return <>{paint(text)}</>;
  let start = count > 3 ? count - 2 : count - 1;
  let end = count;
  const name = words.map((word) => word.includes("WiiZ")).lastIndexOf(true);
  if (name >= start) {
    if (name < count - 1) start = name + 1;
    else { start = 0; end = Math.min(count > 3 ? 2 : 1, words.findIndex((word) => word.includes("WiiZ"))); }
  }
  const before = words.slice(0, start).join(" ");
  const after = words.slice(end).join(" ");
  return <>{before}{before && " "}{paint(words.slice(start, end).join(" "))}{after && " "}{after}</>;
}
