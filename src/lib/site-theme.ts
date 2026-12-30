import type { BrandContent } from "@/src/types/site";

const FONTS: Record<string, string> = {
  Inter: '"Inter", "Segoe UI", system-ui, sans-serif',
  Nunito: '"Nunito", "Inter", system-ui, sans-serif',
  System: 'system-ui, "Segoe UI", sans-serif',
};
const within = (value: string, min: number, max: number, fallback: number) => {
  const number = Number(value);
  return Number.isFinite(number) && number >= min && number <= max ? number : fallback;
};

/** The design settings from the CMS as CSS. Used by the website and the Solutions page. */
export function themeCss(brand: BrandContent) {
  const c = brand.colors;
  const t = brand.type;
  const colors = Object.entries({ navy: c.navy, blue: c.blue, blue2: c.blueBright, accent: c.accent, orange: c.orange, magenta: c.magenta })
    .filter(([, value]) => /^#[0-9a-fA-F]{6}$/.test(value))
    .map(([name, value]) => `--wz-${name}:${value};`)
    .join("");
  const type = [
    `--wz-font:${FONTS[t.bodyFont] ?? FONTS.Inter}`,
    `--wz-heading-font:${FONTS[t.headingFont] ?? FONTS.Inter}`,
    `--wz-h1:${within(t.h1, 32, 72, 56)}px`,
    `--wz-h2:${within(t.h2, 24, 48, 36)}px`,
    `--wz-h3:${within(t.h3, 16, 28, 20)}px`,
    `--wz-heading-weight:${within(t.headingWeight, 500, 800, 700)}`,
  ].join(";");
  return `:root{${colors}${type};font-size:${within(t.textSize, 14, 18, 16)}px}`;
}

/** Custom CSS typed in the CMS. "<" is removed so it cannot close the style tag. */
export const customCss = (brand: BrandContent) => brand.customCss.replace(/</g, "");
