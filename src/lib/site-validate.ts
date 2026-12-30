const SAFE_LINK = /^(|\/(?!\/).*|#.*|https?:\/\/.+|mailto:.+|tel:.+)$/i;
const LINK_KEYS = new Set(["href", "logo", "footerLogo", "media", "image", "picture"]);

/** Rejects links such as "javascript:" anywhere inside saved content. */
export function isSafeContent(value: unknown): boolean {
  if (Array.isArray(value)) return value.every(isSafeContent);
  if (value && typeof value === "object") {
    return Object.entries(value).every(([key, item]) =>
      LINK_KEYS.has(key) && typeof item === "string" ? SAFE_LINK.test(item.trim()) : isSafeContent(item),
    );
  }
  return true;
}
