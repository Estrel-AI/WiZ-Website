"use client";

import { T, useSiteText } from "@/src/components/website/site-text";
import {
  AUTH_EVENT_NAME,
  AUTH_TOKEN_KEY,
  AUTH_USER_KEY,
  BUSINESS_LOGIN_URL,
  DEVELOPER_LOGIN_URL,
  getWebsiteHubLabel,
  getWebsiteHubUrl,
  hasWebsiteSession,
  resolveWebsiteAccountType,
} from "@/src/features/auth/website-auth";
import { ChevronDown, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import SalesBannerStrip from "@/src/components/website/sales-banner-strip";


const isNavLinkActive = (pathname: string, href: string) => {
  if (href === "/") {
    return pathname === href;
  }

  return pathname === href || pathname.startsWith(`${href}/`);
};

type WebsiteNavbarProps = {
  salesBarText?: string | null;
  menu: { label: string; href: string; visible: boolean }[];
  logo: string;
  logoAlt: string;
};

export default function WebsiteNavbar({ salesBarText, menu, logo, logoAlt }: WebsiteNavbarProps) {
  const tx = useSiteText();
  const navLinks = menu.filter((item) => item.visible && item.label && item.href);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [hubUrl, setHubUrl] = useState<string | null>(null);
  const [hubLabel, setHubLabel] = useState("Go to Hub");
  const pathname = usePathname();

  useEffect(() => {
    const syncAuthState = () => {
      const authed = hasWebsiteSession();
      setIsAuthenticated(authed);
      setHubUrl(authed ? getWebsiteHubUrl() : null);
      setHubLabel(authed ? getWebsiteHubLabel() : "Go to Hub");

      if (authed) {
        void resolveWebsiteAccountType();
      }
    };

    syncAuthState();
    window.addEventListener("storage", syncAuthState);
    window.addEventListener(AUTH_EVENT_NAME, syncAuthState);

    return () => {
      window.removeEventListener("storage", syncAuthState);
      window.removeEventListener(AUTH_EVENT_NAME, syncAuthState);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? "hidden" : "";

    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 320);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSignOut = () => {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTH_USER_KEY);
    setIsAuthenticated(false);
    window.dispatchEvent(new Event(AUTH_EVENT_NAME));
    setMobileMenuOpen(false);
  };

    return (
    <>
      {salesBarText?.trim() ? <SalesBannerStrip text={salesBarText} /> : null}

      <nav className="sticky top-0 z-50 shadow-sm font-sans">
        <div className="bg-white border-b border-gray-100">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex h-16 items-center justify-between md:h-18">
              <Link href="/" className="flex flex-shrink-0 items-center cursor-pointer">
                <img src={logo} alt={logoAlt} className="lg:h-16 h-12 w-auto" />
              </Link>
              <div className="hidden xl:flex items-center space-x-6 2xl:space-x-8 whitespace-nowrap">
                {navLinks.map((nav) => (
                  <Link
                    key={nav.label}
                    href={nav.href}
                    title={nav.label}
                    className={`md:text-base text-sm font-semibold transition ${isNavLinkActive(pathname, nav.href) ? "text-tertiary wz-underline pb-1.5" : "text-gray-600 hover:text-gray-900"}`}
                  >
                    {nav.label}
                  </Link>
                ))}
                {isAuthenticated ? (
                  <>
                    {hubUrl ? (
                      <Link
                        href={hubUrl}
                        target="_blank"
                        rel="noreferrer"
                        title="Go to your hub"
                        className="inline-flex items-center gap-2 rounded-full border border-tertiary/30 bg-white px-6 py-2.5 text-sm font-semibold text-tertiary shadow-sm transition hover:bg-tertiary/5 md:text-base"
                      >
                        {hubLabel}
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2m-4 0V9a1 1 0 00-1-1H8m0 0V5a2 2 0 012-2h4a2 2 0 012 2v4M7 12l-4-4m0 0l4-4m-4 4h18" />
                        </svg>
                      </Link>
                    ) : null}
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="rounded-full px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:scale-105 hover:bg-opacity-90 md:text-base bg-[var(--wz-blue)]"
                    ><T k="header.61fd08ff" d={"Sign Out"} /></button>
                  </>
                ) : (
                  <>
                    <a
                      key="register"
                      href="/register"
                      title="Create an account"
                      className={`md:text-base text-sm font-bold transition ${pathname === "/register" ? "text-tertiary wz-underline pb-1.5" : "text-gray-600 hover:opacity-80"}`}
                    ><T k="header.0b81497c" d={"Sign up"} /></a>
                    <div className="group relative" data-open={loginOpen} onMouseLeave={() => setLoginOpen(false)}>
                      <button
                        type="button"
                        data-login=""
                        aria-haspopup="true"
                        aria-expanded={loginOpen}
                        onClick={() => setLoginOpen((open) => !open)}
                        className={`bg-[var(--wz-blue)] inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:scale-105 hover:bg-opacity-90 md:text-base ${pathname === "/login" ? "ring-2 ring-tertiary/30" : ""}`}
                      ><T k="header.4e5a2893" d={"Login"} /><ChevronDown className="h-4 w-4 transition-transform duration-200 group-hover:rotate-180" />
                      </button>
                      <div className="invisible absolute right-0 top-full z-30 mt-3 w-52 translate-y-2 rounded-2xl border border-gray-100 bg-white p-2 opacity-0 shadow-[0_20px_45px_rgba(15,23,42,0.12)] transition-all duration-200 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-data-[open=true]:visible group-data-[open=true]:translate-y-0 group-data-[open=true]:opacity-100">
                        <Link
                          href={DEVELOPER_LOGIN_URL}
                          target="_blank"
                          rel="noreferrer"
                          title="Log in to the developer hub"
                          className="block rounded-xl px-4 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 hover:text-gray-900"
                        ><T k="header.b26bc867" d={"WiiZ for Developer"} /></Link>
                        <Link
                          href={BUSINESS_LOGIN_URL}
                          target="_blank"
                          rel="noreferrer"
                          title="Log in to the business hub"
                          className="block rounded-xl px-4 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 hover:text-gray-900"
                        ><T k="header.fc870a13" d={"WiiZ for Business"} /></Link>
                      </div>
                    </div>
                  </>
                )}
              </div>
              <div className="xl:hidden flex items-center">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  className="text-gray-600 hover:text-gray-900 focus:outline-none"
                >
                  <Menu className="h-6 w-6" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </nav>

      <div
        className={`fixed inset-0 z-[60] bg-black/50 transition-opacity duration-300 ${mobileMenuOpen ? "opacity-100" : "pointer-events-none opacity-0"}`}
        onClick={() => setMobileMenuOpen(false)}
      />
      <div
        className={`fixed top-0 right-0 z-[70] flex h-full w-full transform flex-col bg-white shadow-2xl transition-transform duration-300 ease-in-out sm:w-80 xl:hidden ${mobileMenuOpen ? "translate-x-0" : "translate-x-full"}`}
      >
        <div className="flex items-center justify-between border-b border-gray-100 p-6">
          <Link
            href="/"
            className="flex flex-shrink-0 items-center cursor-pointer"
            onClick={() => setMobileMenuOpen(false)}
          >
            <img src={logo} alt={logoAlt} className="h-12 w-auto" />
          </Link>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="text-gray-600 hover:text-gray-900 focus:outline-none"
          >
            <X className="h-6 w-6" />
          </button>
        </div>
        <div className="flex flex-col space-y-6 overflow-y-auto p-6">
          {navLinks.map((nav) => (
            <Link
              key={nav.label}
              href={nav.href}
              title={nav.label}
              onClick={() => setMobileMenuOpen(false)}
              className={`text-lg font-semibold transition ${isNavLinkActive(pathname, nav.href) ? "text-tertiary" : "text-gray-800 hover:text-gray-500"}`}
            >
              {nav.label}
            </Link>
          ))}
          <hr className="border-gray-100" />
          {!isAuthenticated ? (
            <a
              href="/register"
              onClick={() => setMobileMenuOpen(false)}
              className="text-lg font-bold text-tertiary transition hover:opacity-80"
            ><T k="header.2ba4023d" d={"Sign Up"} /></a>
          ) : null}
          <div className="space-y-3">
            {isAuthenticated ? (
              <>
                {hubUrl ? (
                  <Link
                    href={hubUrl}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-center gap-2 rounded-full border border-tertiary/30 bg-white px-6 py-3 text-center text-base font-semibold text-tertiary shadow-sm transition hover:bg-tertiary/5"
                  >
                    {hubLabel}
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2m-4 0V9a1 1 0 00-1-1H8m0 0V5a2 2 0 012-2h4a2 2 0 012 2v4M7 12l-4-4m0 0l4-4m-4 4h18" />
                    </svg>
                  </Link>
                ) : null}
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="block w-full rounded-full px-6 py-3 text-center text-base font-semibold text-white shadow-sm transition hover:bg-opacity-90 bg-[var(--wz-blue)]"
                ><T k="header.61fd08ff" d={"Sign Out"} /></button>
              </>
            ) : (
              <>
                <Link
                  href={DEVELOPER_LOGIN_URL}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block rounded-full px-6 py-3 text-center text-base font-semibold text-white shadow-sm transition hover:bg-opacity-90 bg-[var(--wz-blue)]"
                ><T k="header.b26bc867" d={"WiiZ for Developer"} /></Link>
                <Link
                  href={BUSINESS_LOGIN_URL}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block rounded-full px-6 py-3 text-center text-base font-semibold text-white shadow-sm transition hover:bg-opacity-90 bg-[var(--wz-blue)]"
                ><T k="header.fc870a13" d={"WiiZ for Business"} /></Link>
              </>
            )}
          </div>
        </div>
      </div>

      <button
        type="button"
        aria-label={tx("header.d9c883a9", "Back to top")}
        onClick={scrollToTop}
        className={`wz-float bg-[var(--wz-blue)] fixed bottom-20 right-4 z-40 group flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-white shadow-[0_14px_35px_rgba(30,67,152,0.35)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(30,67,152,0.45)] md:bottom-24 md:right-6 md:h-12 md:w-12 ${showScrollTop ? "translate-y-0 pointer-events-auto opacity-100" : "pointer-events-none translate-y-4 opacity-0"}`}
      >
        <span className="absolute inset-0 rounded-2xl bg-white/10 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        <span className="absolute -inset-2 -z-10 rounded-[1.25rem] bg-quaternary/20 blur-xl" />
        <svg className="relative h-5 w-5 md:h-6 md:w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.25" d="M12 19V5m0 0l-6 6m6-6l6 6" />
        </svg>
      </button>
    </>
  );
}
