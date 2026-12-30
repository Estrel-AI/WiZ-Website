"use client";

import { hl } from "@/src/components/website/hl";
import PageHero from "@/src/components/website/page-hero";
import { recordEnquiry } from "@/src/lib/record-enquiry";
import { T, useSiteText } from "@/src/components/website/site-text";
import { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { RECAPTCHA_SITE_KEY, UTILITY_API_BASE_URL, buildPublicApiUrl } from "@/src/config/public-env";
import { partnerLogos } from "@/src/data/partners";
import {
  sanitizeEmailInput,
  sanitizeFormTextInput,
  sanitizePhoneInput,
  sanitizeWebsiteInput,
} from "@/src/lib/input-sanitization";

const DEFAULT_PARTNER_SECTION_ORDER = ["BANNER", "PATHWAY", "BENEFITS", "FORM", "FIND_PARTNER"];

type PartnerForm = {
  first_name: string;
  last_name: string;
  email: string;
  mobile_phone: string;
  job_title: string;
  organization: string;
  company_website: string;
  primary_industry: string;
};

const initialFormData: PartnerForm = {
  first_name: "",
  last_name: "",
  email: "",
  mobile_phone: "",
  job_title: "",
  organization: "",
  company_website: "",
  primary_industry: "",
};


declare global {
  interface Window {
    grecaptcha?: {
      ready?: (callback: () => void) => void;
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          callback: (token: string) => void;
          "expired-callback": () => void;
          "error-callback": () => void;
        },
      ) => number;
      reset: (widgetId?: number) => void;
    };
  }
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error) {
    return error.message;
  }

  return "An error occurred. Please try again.";
}

export default function PartnerPage() {
  const tx = useSiteText();
  const [selectedProgram, setSelectedProgram] = useState("integration");
  const [formData, setFormData] = useState<PartnerForm>(initialFormData);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [recaptchaToken, setRecaptchaToken] = useState("");
  const [recaptchaLoaded, setRecaptchaLoaded] = useState(false);

  const [partnerHeader, setPartnerHeader] = useState<{
    heading: string;
    description: string | null;
    buttonText: string | null;
    buttonUrl: string | null;
    backgroundImage: string | null;
  } | null>(null);
  const [pathwaysHeader, setPathwaysHeader] = useState<{ heading: string; description: string | null } | null>(null);
  const [pathways, setPathways] = useState<
    Array<{ id: number; title: string; description: string; points: string[]; buttonText: string }>
  >([]);
  const [benefitsHeader, setBenefitsHeader] = useState<{ heading: string; description: string | null } | null>(null);
  const [benefits, setBenefits] = useState<
    Array<{ id: number; title: string; description: string; image: string }>
  >([]);
  const [sectionKeys, setSectionKeys] = useState<string[]>(DEFAULT_PARTNER_SECTION_ORDER);

  const recaptchaContainerRef = useRef<HTMLDivElement | null>(null);
  const recaptchaWidgetIdRef = useRef<number | null>(null);
  const formSectionRef = useRef<HTMLElement | null>(null);
  const pathwaySectionRef = useRef<HTMLElement | null>(null);
  const findPartnerSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/section-headers/PARTNER_HEADER").then((r) => r.json()).catch(() => null),
      fetch("/api/section-headers/PARTNER_PATHWAYS").then((r) => r.json()).catch(() => null),
      fetch("/api/section-headers/PARTNER_BENEFITS").then((r) => r.json()).catch(() => null),
      fetch("/api/partner-pathways").then((r) => r.json()).catch(() => null),
      fetch("/api/partner-benefits").then((r) => r.json()).catch(() => null),
      fetch("/api/section-order?pageKey=PARTNER").then((r) => r.json()).catch(() => null),
    ]).then(([hRes, pHeadRes, bHeadRes, pathRes, benRes, orderRes]) => {
      if (!active) return;
      if (hRes?.success && hRes?.data) setPartnerHeader(hRes.data);
      if (pHeadRes?.success && pHeadRes?.data) setPathwaysHeader(pHeadRes.data);
      if (bHeadRes?.success && bHeadRes?.data) setBenefitsHeader(bHeadRes.data);
      if (pathRes?.success && Array.isArray(pathRes?.data)) setPathways(pathRes.data);
      if (benRes?.success && Array.isArray(benRes?.data)) setBenefits(benRes.data);
      if (orderRes?.success && Array.isArray(orderRes?.data) && orderRes.data.length > 0) {
        setSectionKeys(orderRes.data);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const markRecaptchaAsLoaded = () => {
    if (window.grecaptcha && typeof window.grecaptcha.render === "function") {
      setRecaptchaLoaded(true);
    }
  };

  useEffect(() => {
    if (!recaptchaLoaded || !recaptchaContainerRef.current || recaptchaWidgetIdRef.current !== null) {
      return;
    }

    const renderRecaptcha = () => {
      if (!window.grecaptcha || typeof window.grecaptcha.render !== "function" || !recaptchaContainerRef.current) {
        return;
      }

      recaptchaWidgetIdRef.current = window.grecaptcha.render(recaptchaContainerRef.current, {
        sitekey: RECAPTCHA_SITE_KEY,
        callback: (token: string) => {
          setRecaptchaToken(token);
          setErrorMessage("");
        },
        "expired-callback": () => {
          setRecaptchaToken("");
        },
        "error-callback": () => {
          setRecaptchaToken("");
          setErrorMessage("reCAPTCHA could not be verified. Please try again.");
        },
      });
    };

    if (typeof window.grecaptcha?.ready === "function") {
      window.grecaptcha.ready(renderRecaptcha);
      return;
    }

    renderRecaptcha();
  }, [recaptchaLoaded]);

  useEffect(() => {
    const scriptId = "google-recaptcha-script";
    let pollTimer: number | null = null;

    const existingScript = document.getElementById(scriptId) as HTMLScriptElement | null;

    const startPolling = () => {
      if (pollTimer !== null) {
        window.clearInterval(pollTimer);
      }

      pollTimer = window.setInterval(() => {
        if (window.grecaptcha && typeof window.grecaptcha.render === "function") {
          setRecaptchaLoaded(true);
          if (pollTimer !== null) {
            window.clearInterval(pollTimer);
            pollTimer = null;
          }
        }
      }, 300);
    };

    if (existingScript) {
      existingScript.addEventListener("load", markRecaptchaAsLoaded);
      markRecaptchaAsLoaded();
      startPolling();

      return () => {
        existingScript.removeEventListener("load", markRecaptchaAsLoaded);
        if (pollTimer !== null) {
          window.clearInterval(pollTimer);
        }
      };
    }

    const script = document.createElement("script");
    script.id = scriptId;
    script.src = "https://www.google.com/recaptcha/api.js?render=explicit";
    script.async = true;
    script.defer = true;
    script.addEventListener("load", markRecaptchaAsLoaded);
    document.body.appendChild(script);
    startPolling();

    return () => {
      script.removeEventListener("load", markRecaptchaAsLoaded);
      if (pollTimer !== null) {
        window.clearInterval(pollTimer);
      }
    };
  }, []);

  const handleChange =
    (field: keyof PartnerForm) =>
      (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const rawValue = event.target.value;
        const nextValue =
          field === "email"
            ? sanitizeEmailInput(rawValue)
            : field === "mobile_phone"
              ? sanitizePhoneInput(rawValue)
              : field === "company_website"
                ? sanitizeWebsiteInput(rawValue)
                : field === "primary_industry"
                  ? rawValue
                  : sanitizeFormTextInput(rawValue, { trim: false });

        setFormData((previous) => ({
          ...previous,
          [field]: nextValue,
        }));
      };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const mobilePhone = sanitizePhoneInput(formData.mobile_phone);
    const firstName = sanitizeFormTextInput(formData.first_name);
    const lastName = sanitizeFormTextInput(formData.last_name);
    const email = sanitizeEmailInput(formData.email);
    const jobTitle = sanitizeFormTextInput(formData.job_title);
    const organization = sanitizeFormTextInput(formData.organization);
    const companyWebsite = sanitizeWebsiteInput(formData.company_website);
    const primaryIndustry = formData.primary_industry.trim();
    const phoneRegex = /^(?:\+91|91)?[6789]\d{9}$/;

    if (mobilePhone && !phoneRegex.test(mobilePhone)) {
      setErrorMessage("Please enter a valid mobile number.");
      setSuccessMessage("");
      return;
    }

    if (
      !firstName ||
      !lastName ||
      !email ||
      !jobTitle ||
      !organization ||
      !companyWebsite ||
      !primaryIndustry
    ) {
      setErrorMessage("Please fill in all required fields before submitting.");
      setSuccessMessage("");
      return;
    }

    if (!recaptchaToken) {
      setErrorMessage("Please complete the reCAPTCHA.");
      setSuccessMessage("");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");
    setSuccessMessage("");

    const data = {
      first_name: firstName,
      last_name: lastName,
      email,
      job_title: jobTitle,
      mobile_phone: mobilePhone,
      organization,
      company_website: companyWebsite,
      primary_industry: primaryIndustry,
      program_system_integration: selectedProgram === "integration" ? "Yes" : "No",
      program_technology: selectedProgram === "technology" ? "Yes" : "No",
      program_education: selectedProgram === "education" ? "Yes" : "No",
      recaptcha_token: recaptchaToken,
    };

    let recorded = false;
    try {
      const response = await fetch(buildPublicApiUrl(UTILITY_API_BASE_URL, "/partnerProgram"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      const payload = await response.json().catch(() => null);
      recordEnquiry("partner", data, response.ok);
      recorded = true;

      if (!response.ok) {
        throw new Error(payload?.message || `HTTP error! status: ${response.status}`);
      }

      setFormData(initialFormData);
      setSelectedProgram("integration");
      setRecaptchaToken("");
      setErrorMessage("");
      setSuccessMessage(payload?.message || "Your partner application has been sent successfully.");

      if (window.grecaptcha && recaptchaWidgetIdRef.current !== null) {
        window.grecaptcha.reset(recaptchaWidgetIdRef.current);
      }
    } catch (error) {
      if (!recorded) recordEnquiry("partner", data, false);
      setErrorMessage(getErrorMessage(error));
      setSuccessMessage("");
      setRecaptchaToken("");

      if (window.grecaptcha && recaptchaWidgetIdRef.current !== null) {
        window.grecaptcha.reset(recaptchaWidgetIdRef.current);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const scrollToForm = () => {
    formSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const scrollToPathway = () => {
    pathwaySectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const scrollToFindPartner = () => {
    findPartnerSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const parsedButtons = (() => {
    const raw = partnerHeader?.buttonText;
    if (raw && raw.trim().startsWith("{")) {
      try {
        const parsed = JSON.parse(raw);
        return {
          primaryText: parsed.primaryText || "Explore and Apply",
          primaryUrl: parsed.primaryUrl || "#pathway",
          secondaryText: parsed.secondaryText || "Find a Partner",
          secondaryUrl: parsed.secondaryUrl || "#find-partner",
        };
      } catch {
        // ignore
      }
    }
    return {
      primaryText: raw || "Explore and Apply",
      primaryUrl: "#pathway",
      secondaryText: "Find a Partner",
      secondaryUrl: "#find-partner",
    };
  })();

  const handleButtonClick = (url: string, defaultScroll: () => void) => {
    if (!url || url === "#pathway") {
      scrollToPathway();
    } else if (url === "#find-partner") {
      scrollToFindPartner();
    } else if (url.startsWith("#")) {
      const el = document.querySelector(url);
      if (el) el.scrollIntoView({ behavior: "smooth" });
      else defaultScroll();
    } else {
      window.location.href = url;
    }
  };

  const orderedSections = sectionKeys.length > 0 ? sectionKeys : DEFAULT_PARTNER_SECTION_ORDER;

  const sectionsByKey: Record<string, ReactNode> = {
    BANNER: (
      <PageHero
        title={partnerHeader?.heading || "Become a Partner"}
        text={partnerHeader?.description ||
          "Partner with us and empower your customers by supporting them in simplifying their AI journey and how they can leverage Agentic AI with Governance and Orchestration."}
        aside={
          <div className="aspect-[16/10] overflow-hidden rounded-2xl border border-[var(--wz-line)] bg-white shadow-[0_14px_34px_rgba(14,30,69,0.10)]">
            <img
              src={partnerHeader?.buttonUrl || "/api/assets/dummy_image/partners-banner-img.jpg"}
              alt={partnerHeader?.heading || "Partnership meeting"}
              className="h-full w-full object-cover"
            />
          </div>
        }
      >
        <button type="button" onClick={() => handleButtonClick(parsedButtons.primaryUrl, scrollToPathway)} className="inline-flex cursor-pointer items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition bg-[var(--wz-blue)] text-white hover:opacity-90">
          {parsedButtons.primaryText} ↗
        </button>
        <button type="button" onClick={() => handleButtonClick(parsedButtons.secondaryUrl, scrollToFindPartner)} className="inline-flex cursor-pointer items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition border border-[var(--wz-blue)] text-[var(--wz-blue)] hover:bg-white">
          {parsedButtons.secondaryText} ↗
        </button>
      </PageHero>
    ),
    PATHWAY: (
      <section ref={pathwaySectionRef} className="bg-[var(--wz-soft)] relative overflow-hidden py-8 md:py-12 font-sans">
        <div className="container mx-auto px-4 md:px-6 lg:px-8 ">
          <div className="text-center max-w-3xl mx-auto mb-8 md:mb-16">
            <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold leading-tight text-[var(--wz-navy)] mb-2" data-aos="fade-up"
              data-aos-duration="800">
              {hl(pathwaysHeader?.heading || "Find Your Partnership Pathway")}
            </h2>
            <p className="text-[var(--wz-mute)] text-base md:text-lg" data-aos="fade-up"
              data-aos-delay="100">
              {pathwaysHeader?.description || "We offer distinct partnership models designed to align with your business goals."}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
            {pathways.length > 0 ? (
              pathways.map((item) => (
                <div
                  key={item.id}
                  className="border border-[var(--wz-line)] rounded-[28px] p-6 md:p-8 flex flex-col h-full shadow-[0_12px_32px_rgba(14,30,69,0.08)] transition-transform hover:-translate-y-1 duration-300 bg-[var(--wz-soft)]"
                >
                  <div className="w-12 h-12 bg-[var(--wz-soft)] border border-[var(--wz-line)] rounded-xl flex items-center justify-center mb-6 text-[var(--wz-mute)] shrink-0">
                    <svg
                      className="w-6 h-6"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="1.5"
                        d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                      />
                    </svg>
                  </div>

                  <h3 className="text-xl md:text-2xl font-bold text-[var(--wz-blue)] mb-2 tracking-tight">
                    {item.title}
                  </h3>
                  <p className="text-[var(--wz-mute)] text-[0.875rem] md:text-base leading-relaxed mb-6">
                    {item.description}
                  </p>

                  <ul className="space-y-3 mb-8 flex-grow text-[var(--wz-mute)] text-[0.875rem] md:text-base leading-relaxed">
                    {item.points.map((pt, pIdx) => (
                      <li key={pIdx} className="flex items-start gap-2.5">
                        <span className="text-[var(--wz-mute)] font-bold select-none">•</span>
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-auto">
                    <button
                      type="button"
                      onClick={scrollToForm}
                      className="inline-block text-white text-[0.875rem] px-6 py-2.5 rounded-full font-semibold shadow-md transition-all hover:scale-105 duration-300 cursor-pointer bg-[var(--wz-blue)]"
                    >
                      {item.buttonText || "Register Now"}
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-3 text-center py-6 text-[var(--wz-mute)] italic"><T k="partner.413cb736" d={"No partnership pathways configured yet."} /></div>
            )}
          </div>
        </div>
      </section>
    ),
    BENEFITS: (
      <section className="bg-white relative overflow-hidden py-8 md:py-12 font-sans">
        <div className="container mx-auto px-4 md:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-3xl mx-auto mb-8 md:mb-16">
            <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold text-center text-[var(--wz-navy)] tracking-tight mb-3" data-aos="fade-up"
              data-aos-duration="700">
              {hl(benefitsHeader?.heading || "Grow Your Business with WiiZ Ecosystem")}
            </h2>
            <p className="text-[var(--wz-mute)] text-base md:text-lg md:leading-relaxed" data-aos="fade-up"
              data-aos-delay="100">
              {benefitsHeader?.description || "Join our partner network to deliver state-of-the-art AI solutions."}
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {benefits.length > 0 ? (
              benefits.map((item) => (
                <div
                  key={item.id}
                  className="bg-[#FFFFFF0D] border border-[var(--wz-line)] rounded-2xl md:rounded-3xl overflow-hidden flex flex-col transition-transform hover:-translate-y-1 duration-300 shadow-xl"
                  data-aos="fade-up"
                >
                  <div className="w-full h-48 md:h-52 lg:h-64 overflow-hidden bg-white">
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5 lg:p-6 flex flex-col flex-1">
                    <h3 className="text-xl lg:text-2xl font-semibold text-[var(--wz-navy)] mb-2">
                      {item.title}
                    </h3>
                    <p className="text-[var(--wz-mute)] text-[0.875rem] lg:text-base md:leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-3 text-center py-6 text-[var(--wz-mute)] italic"><T k="partner.dc8a9ab3" d={"No partner benefits configured yet."} /></div>
            )}
          </div>
          <div className="mt-8 md:mt-16 flex justify-center">
            <button
              type="button"
              onClick={scrollToForm}
              className="inline-flex items-center justify-center transition-transform hover:scale-105 duration-300 shadow-xl text-white px-4 md:px-6 lg:px-10 py-2 md:py-3.5 font-medium rounded-full transition-all duration-300 cursor-pointer bg-[var(--wz-blue)]"
            ><T k="partner.6bd2e865" d={"Apply to Become a Partner"} /></button>
          </div>
        </div>
      </section>
    ),
    FORM: (
      <section
        ref={formSectionRef}
        className="bg-white relative overflow-hidden py-8 md:py-12 font-sans scroll-mt-24"
      >
        <div className="max-w-5xl mx-auto px-4 md:px-6 lg:px-8 relative z-10">
          <div className="text-center mb-8 md:mb-12">
            <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold leading-tight text-[var(--wz-navy)] mb-2" data-aos="fade-up"
              data-aos-duration="700"><T k="partner.b5e416ec" d={"Partner Program Application"} hl /></h2>
            <p className="text-[var(--wz-mute)]  text-base md:text-lg" data-aos="fade-up"
              data-aos-delay="100"><T k="partner.7220c186" d={"Please submit the below form to connect with the WiiZ partner team."} /></p>
          </div>

          <div className="wz-form mx-auto max-w-4xl p-5 md:p-8">
            <form onSubmit={handleSubmit}>
              <h3 className="flex items-center gap-4 text-[var(--wz-blue2)] text-[0.875rem] capitalize mb-4 md:mb-6">
                <span className="whitespace-nowrap tracking-widest"><T k="partner.3449cf73" d={"Your Details"} /></span>
                <span className="flex-1 h-[1px] bg-[var(--wz-tint)]"></span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 mb-6 md:mb-12">
                <div className="flex flex-col gap-2">
                  <label className="text-sm text-[var(--wz-mute)]"><T k="partner.422f646a" d={"First Name *"} /></label>
                  <input
                    type="text"
                    value={formData.first_name}
                    onChange={handleChange("first_name")}
                    placeholder={tx("partner.5753a498", "John")}
                    className="bg-[#FFFFFF0D] border border-[var(--wz-line)] rounded-xl px-3 md:px-4 py-2 md:py-3 text-[var(--wz-navy)] focus:outline-none focus:border-tertiary  transition-colors"
                    required
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-sm text-[var(--wz-mute)]"><T k="partner.b162cd67" d={"Last Name *"} /></label>
                  <input
                    type="text"
                    value={formData.last_name}
                    onChange={handleChange("last_name")}
                    placeholder={tx("partner.27ff191d", "Deo")}
                    className="bg-[#FFFFFF0D] border border-[var(--wz-line)] rounded-xl px-3 md:px-4 py-2 md:py-3 text-[var(--wz-navy)] focus:outline-none focus:border-tertiary  transition-colors"
                    required
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-sm text-[var(--wz-mute)]"><T k="partner.ff92ba7e" d={"Email Address *"} /></label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={handleChange("email")}
                    placeholder={tx("partner.3be379ab", "john@company.com")}
                    className="bg-[#FFFFFF0D] border border-[var(--wz-line)] rounded-xl px-3 md:px-4 py-2 md:py-3 text-[var(--wz-navy)] focus:outline-none focus:border-tertiary  transition-colors"
                    required
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-sm text-[var(--wz-mute)]"><T k="partner.5968acfb" d={"Mobile Number"} /></label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={formData.mobile_phone}
                    onChange={handleChange("mobile_phone")}
                    placeholder="9876543210"
                    className="bg-[#FFFFFF0D] border border-[var(--wz-line)] rounded-xl px-3 md:px-4 py-2 md:py-3 text-[var(--wz-navy)] focus:outline-none focus:border-tertiary  transition-colors"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-sm text-[var(--wz-mute)]"><T k="partner.6f9f0a53" d={"Job Title *"} /></label>
                  <input
                    type="text"
                    value={formData.job_title}
                    onChange={handleChange("job_title")}
                    placeholder={tx("partner.92d49a47", "Product VP")}
                    className="bg-[#FFFFFF0D] border border-[var(--wz-line)] rounded-xl px-3 md:px-4 py-2 md:py-3  text-[var(--wz-navy)] focus:outline-none focus:border-tertiary  transition-colors"
                    required
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-sm text-[var(--wz-mute)]"><T k="partner.02b29e49" d={"Company Name *"} /></label>
                  <input
                    type="text"
                    value={formData.organization}
                    onChange={handleChange("organization")}
                    placeholder={tx("partner.ce6eba7a", "Enter Your Company Name")}
                    className="bg-[#FFFFFF0D] border border-[var(--wz-line)] rounded-xl px-3 md:px-4 py-2 md:py-3 text-[var(--wz-navy)] focus:outline-none focus:border-tertiary  transition-colors"
                    required
                  />
                </div>
              </div>
              <h3 className="flex items-center gap-4 text-[var(--wz-blue2)] text-[0.875rem] capitalize mb-4 md:mb-6">
                <span className="whitespace-nowrap tracking-widest"><T k="partner.934fd4f2" d={"Company Details"} /></span>
                <span className="flex-1 h-[1px] bg-[var(--wz-tint)]"></span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 mb-6 md:mb-12">
                <div className="flex flex-col gap-2">
                  <label className="text-sm text-[var(--wz-mute)]"><T k="partner.73f95a16" d={"Company Website *"} /></label>
                  <input
                    type="url"
                    value={formData.company_website}
                    onChange={handleChange("company_website")}
                    placeholder={tx("partner.c36516dc", "Share your Corporate website")}
                    className="bg-[#FFFFFF0D] border border-[var(--wz-line)] rounded-xl px-3 md:px-4 py-2 md:py-3 text-[var(--wz-navy)] focus:outline-none focus:border-tertiary  transition-colors"
                    required
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-sm text-[var(--wz-mute)]"><T k="partner.3db4b98d" d={"Primary Industry *"} /></label>
                  <div className="relative">
                    <select
                      value={formData.primary_industry}
                      onChange={handleChange("primary_industry")}
                      className="w-full bg-[#FFFFFF0D] border border-[var(--wz-line)] rounded-xl px-3 md:px-4 py-2 md:py-3 text-[var(--wz-navy)] focus:outline-none focus:border-tertiary  transition-colors appearance-none"
                      required
                    >
                      <option
                        value=""
                        disabled
                        className="bg-white text-[var(--wz-mute)]"
                      >
                        Select
                      </option>
                      <option value="tech" className="bg-white text-[var(--wz-navy)]">
                        Technology
                      </option>
                      <option
                        value="financial_services"
                        className="bg-white text-[var(--wz-navy)]"
                      >
                        Financial Services
                      </option>
                      <option
                        value="education"
                        className="bg-white text-[var(--wz-navy)]"
                      >
                        Education
                      </option>
                      <option
                        value="healthcare"
                        className="bg-white text-[var(--wz-navy)]"
                      >
                        Healthcare
                      </option>
                      <option
                        value="manufacturing"
                        className="bg-white text-[var(--wz-navy)]"
                      >
                        Manufacturing
                      </option>
                      <option
                        value="retail_ecommerce"
                        className="bg-white text-[var(--wz-navy)]"
                      >
                        Retail / E-commerce
                      </option>
                      <option value="other" className="bg-white text-[var(--wz-navy)]">
                        Other
                      </option>
                    </select>

                    <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none">
                      <svg
                        className="w-4 h-4 text-[var(--wz-mute)]"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M19 9l-7 7-7-7"
                        />
                      </svg>
                    </div>
                  </div>
                </div>

              </div>

              <h3 className="flex items-center gap-4 text-[var(--wz-blue2)] text-[0.875rem] capitalize mb-4 md:mb-6">
                <span className="whitespace-nowrap tracking-widest"><T k="partner.be887b86" d={"Program Selection"} /></span>
                <span className="flex-1 h-[1px] bg-[var(--wz-tint)]"></span>
              </h3>
              <div
                className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 md:mb-10"
                role="radiogroup"
                aria-label={tx("partner.cd67066a", "Program selection")}
              >
                <label
                  className={`cursor-pointer relative rounded-2xl p-4 md:p-6 flex flex-col transition-all ${selectedProgram === "integration"
                      ? "border border-[var(--wz-blue)] shadow-[0_0_15px_rgba(43,87,196,0.2)] bg-white"
                      : "bg-[#FFFFFF0D] border border-[var(--wz-line)] hover:border-[var(--wz-line)]"
                    }`}
                >
                  <input
                    type="radio"
                    name="program"
                    value="integration"
                    className="hidden"
                    checked={selectedProgram === "integration"}
                    onChange={() => setSelectedProgram("integration")}
                  />
                  <div
                    className={`absolute top-4 right-4 w-6 md:w-8 h-6 md:h-8 rounded-full border flex items-center justify-center transition-all ${selectedProgram === "integration"
                        ? "bg-[var(--wz-tint)] border-[var(--wz-blue)]"
                        : "bg-[var(--wz-soft)] border-[var(--wz-line)]"
                      }`}
                  >
                    {selectedProgram === "integration" && (
                      <svg
                        className="w-3 md:w-4 h-3 md:h-4 text-[var(--wz-blue2)]"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="3"
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    )}
                  </div>
                  <div
                    className={`w-8 md:w-10 h-8 md:h-10 border rounded-lg flex items-center justify-center mb-4 ${selectedProgram === "integration"
                        ? "bg-[var(--wz-tint)] border-[var(--wz-line)]"
                        : "bg-[var(--wz-soft)] border-[var(--wz-line)]"
                      }`}
                  >
                    <svg
                      className={`md:w-5 md:h-5 w-4 h-4 ${selectedProgram === "integration"
                          ? "text-[var(--wz-navy)]"
                          : "text-[var(--wz-mute)]"
                        }`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="1.5"
                        d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                      />
                    </svg>
                  </div>
                  <h4 className="text-[var(--wz-navy)] font-semibold text-lg mb-2"><T k="partner.0095c0d1" d={"System Integration Partner"} /></h4>
                  <p className="text-[var(--wz-mute)] text-[0.875rem]  leading-relaxed"><T k="partner.7e3f76c5" d={"For software reselling and professional services organization."} /></p>
                </label>

                <label
                  className={`cursor-pointer relative rounded-2xl p-4 md:p-6 flex flex-col transition-all ${selectedProgram === "technology"
                      ? "border border-[var(--wz-blue)] shadow-[0_0_15px_rgba(43,87,196,0.2)] bg-white"
                      : "bg-[#FFFFFF0D] border border-[var(--wz-line)] hover:border-[var(--wz-line)]"
                    }`}
                >
                  <input
                    type="radio"
                    name="program"
                    value="technology"
                    className="hidden"
                    checked={selectedProgram === "technology"}
                    onChange={() => setSelectedProgram("technology")}
                  />
                  <div
                    className={`absolute top-4 right-4 w-5 md:w-8 h-5 md:h-8 rounded-full border flex items-center justify-center transition-all ${selectedProgram === "technology"
                        ? "bg-[var(--wz-tint)] border-[var(--wz-blue)]"
                        : "bg-[var(--wz-soft)] border-[var(--wz-line)]"
                      }`}
                  >
                    {selectedProgram === "technology" && (
                      <svg
                        className="w-3 md:w-4 h-3 md:h-4 text-[var(--wz-blue2)]"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="3"
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    )}
                  </div>
                  <div
                    className={`w-8 md:w-10 h-8 md:h-10 border rounded-lg flex items-center justify-center mb-4 ${selectedProgram === "technology"
                        ? "bg-[var(--wz-tint)] border-[var(--wz-line)]"
                        : "bg-[var(--wz-soft)] border-[var(--wz-line)]"
                      }`}
                  >
                    <svg
                      className={`md:w-5 md:h-5 w-4 h-4 ${selectedProgram === "technology"
                          ? "text-[var(--wz-navy)]"
                          : "text-[var(--wz-mute)]"
                        }`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="1.5"
                        d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z"
                      />
                    </svg>
                  </div>
                  <h4 className="text-[var(--wz-navy)] font-semibold text-lg mb-2"><T k="partner.24d5bd73" d={"Technology Partner"} /></h4>
                  <p className="text-[var(--wz-mute)]  text-[0.875rem] leading-relaxed"><T k="partner.60b28238" d={"For software companies embedding AI orchestration into their products."} /></p>
                </label>

                <label
                  className={`cursor-pointer relative rounded-2xl p-4 md:p-6 flex flex-col transition-all ${selectedProgram === "education"
                      ? "border border-[var(--wz-blue)] shadow-[0_0_15px_rgba(43,87,196,0.2)] bg-white"
                      : "bg-[#FFFFFF0D] border border-[var(--wz-line)] hover:border-[var(--wz-line)]"
                    }`}
                >
                  <input
                    type="radio"
                    name="program"
                    value="education"
                    className="hidden"
                    checked={selectedProgram === "education"}
                    onChange={() => setSelectedProgram("education")}
                  />
                  <div
                    className={`absolute top-4 right-4 w-5 md:w-8 h-5 md:h-8 rounded-full border flex items-center justify-center transition-all ${selectedProgram === "education"
                        ? "bg-[var(--wz-tint)] border-[var(--wz-blue)]"
                        : "bg-[var(--wz-soft)] border-[var(--wz-line)]"
                      }`}
                  >
                    {selectedProgram === "education" && (
                      <svg
                        className="w-3 md:w-4 h-3 md:h-4 text-[var(--wz-blue2)]"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="3"
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    )}
                  </div>
                  <div
                    className={`w-8 md:w-10 h-8 md:h-10 border rounded-lg flex items-center justify-center mb-4 ${selectedProgram === "education"
                        ? "bg-[var(--wz-tint)] border-[var(--wz-line)]"
                        : "bg-[var(--wz-soft)] border-[var(--wz-line)]"
                      }`}
                  >
                    <svg
                      className={`w-4 h-4 md:w-5 md:h-5 ${selectedProgram === "education"
                          ? "text-[var(--wz-navy)]"
                          : "text-[var(--wz-mute)]"
                        }`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="1.5"
                        d="M12 14l9-5-9-5-9 5 9 5z M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z M12 14v7"
                      />
                    </svg>
                  </div>
                  <h4 className="text-[var(--wz-navy)] font-semibold text-lg mb-2"><T k="partner.83e9c8d9" d={"Education Partner"} /></h4>
                  <p className="text-[var(--wz-mute)]  text-[0.875rem] leading-relaxed"><T k="partner.d2fe0b7b" d={"For institutions training AI to the next generation professionals."} /></p>
                </label>
              </div>

              <div className="mt-6 md:mt-8 flex flex-col items-center gap-4 text-center">
                <div className="w-full md:w-auto shrink-0 overflow-hidden flex justify-center">
                  <div
                    ref={recaptchaContainerRef}
                    className="min-h-[72px] sm:min-h-[78px] inline-flex origin-center scale-[0.92] sm:scale-100 rounded-md overflow-hidden"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full md:w-auto hover:scale-105 disabled:hover:scale-100 disabled:opacity-70 text-white px-4 md:px-8 py-2.5 md:py-3.5 rounded-full text-sm font-semibold transition-all duration-300 shadow-lg bg-[var(--wz-blue)]"
                >
                  {isSubmitting ? <T k="partner.46a1a691" d={"Submitting..."} /> : <T k="partner.6bd2e865" d={"Apply to Become a Partner"} />}
                </button>
              </div>

              <div className="mt-4 space-y-3">
                {errorMessage ? (
                  <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {errorMessage}
                  </div>
                ) : null}

                {successMessage ? (
                  <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                    {successMessage}
                  </div>
                ) : null}
              </div>
            </form>
          </div>

        </div>
      </section>
    ),
    FIND_PARTNER: (
      <section ref={findPartnerSectionRef} className="bg-white relative overflow-hidden py-8 md:py-12 font-sans">
        <div className="container mx-auto px-4 md:px-6 lg:px-8 relative z-10">
          <div className="text-center mb-8 md:mb-12">
            <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold leading-tight text-[var(--wz-navy)] mb-2" data-aos="fade-up"
              data-aos-duration="700"><T k="partner.233d6744" d={"Find a Partner"} hl /></h2>
            <p className="text-[var(--wz-mute)]  text-base md:text-lg" data-aos="fade-up"
              data-aos-delay="100"><T k="partner.3727270e" d={"Discover trusted partners to scale your business with AI solutions."} /></p>
          </div>
          <div className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-4">
            {partnerLogos.map((partner) => (
              <div
                key={partner.name}
                className="bg-white border border-[var(--wz-line)] rounded-[1rem] md:rounded-[2rem] overflow-hidden flex flex-col transition-transform hover:-translate-y-1 shadow-lg group"
              >
                <div className={`flex min-h-[150px] items-center justify-center px-4 py-6 md:min-h-[190px] ${partner.logoPanelClassName}`}>
                  <img
                    src={partner.logoPath}
                    alt={`${partner.name} logo`}
                    className="h-auto max-h-[110px] w-full object-contain md:max-h-[130px]"
                  />
                </div>
                <div className={`p-4 md:p-6 text-center transition-colors duration-300 flex-1 ${partner.infoPanelClassName}`}>
                  <h3 className={`font-semibold text-lg ${partner.titleClassName}`}>{partner.name}</h3>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    ),
  };

  return (
    <main>
      {orderedSections.map((key) => <div key={key}>{sectionsByKey[key] ?? null}</div>)}
    </main>
  );
}
