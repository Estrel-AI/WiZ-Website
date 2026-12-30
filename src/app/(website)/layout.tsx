import WebsiteChatbotIframe from "@/src/components/website/website-chatbot-iframe";
import WebsiteFooter from "@/src/components/website/website-footer";
import WebsiteNavbar from "@/src/components/website/website-navbar";
import { SiteTextProvider } from "@/src/components/website/site-text";
import WebsiteAnalytics from "@/src/components/website/website-analytics";
import { readWebsiteCmsData } from "@/src/lib/website-cms";
import { fetchPublicHeroSection } from "@/src/lib/website-hero";
import { customCss, themeCss } from "@/src/lib/site-theme";
import { readPublicSetting } from "@/src/lib/site-store";

export const dynamic = "force-dynamic";

export default async function WebsiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [data, heroSection, brand, text] = await Promise.all([
    readWebsiteCmsData(),
    fetchPublicHeroSection().catch(() => null),
    readPublicSetting("brand"),
    readPublicSetting("text"),
  ]);
  const salesBarText = heroSection?.data.salesBarText?.trim() || data.homePage.salesBar.text;

  return (
    <SiteTextProvider value={text}>
      <style dangerouslySetInnerHTML={{ __html: `${themeCss(brand)}\n${customCss(brand)}` }} />
      <WebsiteAnalytics />
      <WebsiteNavbar salesBarText={salesBarText} menu={brand.menu} logo={brand.logo} logoAlt={brand.logoAlt} />
      <section className="wz-page">{children}</section>
      <WebsiteChatbotIframe />
      <WebsiteFooter logo={brand.footerLogo} />
    </SiteTextProvider>
  );
}
