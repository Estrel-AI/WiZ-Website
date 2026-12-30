/**
 * House wording for everything visitors read, including text already saved in the database:
 * the product is always "WiiZ", and "Agentification / Agentified" is used instead of "automation".
 * Addresses, links and ids are left alone. So are legal policies and customer quotes, which are other people's words.
 */
const SKIP_KEY = /slug|url|href|src$|link$|path|email|image|logo|video|icon|^id$|key$|polic|legal|terms|quote|testimonial/i;

const RULES: [RegExp, string][] = [
  [/\bautomation platforms\b/gi, "workflow platforms"],
  [/\bautomatically\b/gi, "by agents"],
  [/\bautomations?\b/gi, "agentification"],
  [/\bautomating\b/gi, "agentifying"],
  [/\bautomates\b/gi, "agentifies"],
  [/\bautomated\b/gi, "agentified"],
  [/\bautomate\b/gi, "agentify"],
  [/\bautomatic\b/gi, "agentic"],
];

function words(text: string) {
  let out = text.replace(/(?<![\w./@-])wi{1,2}z{1,2}(?![\w@]|\.[a-z])/gi, "WiiZ");
  for (const [find, use] of RULES) {
    out = out.replace(find, (found) => (/^[A-Z]/.test(found) || use === "agentification" ? use[0].toUpperCase() + use.slice(1) : use));
  }
  return out;
}

export function houseText(text: string) {
  if (/^(https?:|data:|mailto:|\/)\S*$/.test(text)) return text;
  return text.split(/(<[^>]*>)/).map((part) => (part.startsWith("<") ? part : words(part))).join("");
}

export function houseStyle<V>(value: V): V {
  if (typeof value === "string") return houseText(value) as V;
  if (Array.isArray(value)) return value.map((item) => houseStyle(item)) as V;
  if (value && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, SKIP_KEY.test(key) ? item : houseStyle(item)])) as V;
  }
  return value;
}
