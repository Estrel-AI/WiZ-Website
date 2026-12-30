"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { record } from "@/src/lib/track";

declare global {
  interface Window {
    gtag?: (command: "event", eventName: string, params?: Record<string, unknown>) => void;
    trackEvent?: (eventName: string, params?: Record<string, unknown>) => void;
    onOtpSent?: () => void;
    onOtpFailed?: (errorCode: string, errorMessage: string) => void;
    onSignupComplete?: (method: string, accountType: string) => void;
  }
}

export default function WebsiteAnalytics() {
  const pathname = usePathname();

  // Our own record only; Google Analytics counts page views itself.
  useEffect(() => {
    record("page_view", { page_path: pathname });
  }, [pathname]);

  useEffect(() => {
    let otpAttemptCount = 0;

    window.trackEvent = (eventName, params = {}) => {
      record(eventName, params);
      if (typeof window.gtag !== "undefined") {
        window.gtag("event", eventName, {
          ...params,
        });
      }
    };

    window.onOtpSent = () => {
      window.trackEvent?.("otp_sent", {
        method: "email",
      });
    };

    window.onOtpFailed = (errorCode, errorMessage) => {
      otpAttemptCount += 1;
      window.trackEvent?.("otp_failed", {
        error_code: errorCode,
        error_message: errorMessage,
        attempt_number: otpAttemptCount,
      });
    };

    window.onSignupComplete = (method, accountType) => {
      window.trackEvent?.("signup_complete", {
        method,
        account_type: accountType,
      });
    };

    const handleHeroCtaClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const button = target?.closest(".hero-cta") as HTMLAnchorElement | HTMLButtonElement | null;
      if (!button) {
        return;
      }

      const buttonText = button.textContent?.trim() ?? "";
      const href = button instanceof HTMLAnchorElement
        ? button.getAttribute("href")
        : null;

      window.trackEvent?.("hero_cta_click", {
        button_location: "homepage_hero",
        button_text: buttonText,
        link_url: href || window.location.pathname,
      });
    };

    // Every button and link, by its label and where it goes. Typed values are never read.
    const handleAnyClick = (event: MouseEvent) => {
      const el = (event.target as HTMLElement | null)?.closest?.("a[href], button");
      if (!el || el.closest(".hero-cta")) return;
      const label = (el.getAttribute("aria-label") || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 60);
      const link = el.getAttribute("href") ?? "";
      if (!label || label.includes("@") || link.startsWith("mailto:") || link.startsWith("tel:")) return;
      const name = /^https?:/.test(link) && !link.startsWith(window.location.origin) ? "outbound_click" : "ui_click";
      window.trackEvent?.(name, { label, link_url: link.split("?")[0].slice(0, 100), page_path: window.location.pathname });
    };
    // How far down each page visitors get.
    let seen = 0, page = window.location.pathname;
    const handleDepth = () => {
      if (page !== window.location.pathname) { page = window.location.pathname; seen = 0; }
      const depth = ((window.scrollY + window.innerHeight) / document.documentElement.scrollHeight) * 100;
      const step = [90, 50].find((mark) => depth >= mark && seen < mark);
      if (step) { seen = step; window.trackEvent?.("scroll_depth", { percent: step, page_path: page }); }
    };

    document.addEventListener("click", handleAnyClick);
    window.addEventListener("scroll", handleDepth, { passive: true });
    document.addEventListener("click", handleHeroCtaClick);

    return () => {
      document.removeEventListener("click", handleHeroCtaClick);
      document.removeEventListener("click", handleAnyClick);
      window.removeEventListener("scroll", handleDepth);
    };
  }, []);

  useEffect(() => {
    const isBlogDetailPage = /^\/blog\/[^/]+\/?$/.test(window.location.pathname);
    if (!isBlogDetailPage) {
      return;
    }

    let startTime = Date.now();
    let totalActiveTime = 0;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        totalActiveTime += Date.now() - startTime;
      } else {
        startTime = Date.now();
      }
    };

    const handleBeforeUnload = () => {
      if (!document.hidden) {
        totalActiveTime += Date.now() - startTime;
      }

      const activeSeconds = Math.floor(totalActiveTime / 1000);
      if (activeSeconds >= 30) {
        window.trackEvent?.("article_read", {
          article_slug: window.location.pathname,
          active_time_seconds: activeSeconds,
          article_name: document.title,
        });
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, []);

  return null;
}
