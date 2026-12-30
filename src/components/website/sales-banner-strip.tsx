"use client";

type SalesBannerStripProps = {
  text: string;
  className?: string;
};

/** Decorative emoji are stripped, including ones already saved in the CMS. */
const formatBannerText = (text: string) => text.replace(/[\p{Extended_Pictographic}\uFE0F]/gu, "").trim();

export default function SalesBannerStrip({
  text,
  className = "",
}: SalesBannerStripProps) {
  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-r from-[var(--wz-blue-deep)] via-[var(--wz-navy)] to-[var(--wz-navy)] ${className}`.trim()}
    >
      <div className="relative z-10 container mx-auto flex items-center justify-center px-4 py-1 text-center font-sans text-[0.875rem] font-semibold capitalize text-white sm:px-6 sm:py-2 md:text-base lg:px-8">
        {formatBannerText(text)}
      </div>
    </div>
  );
}
