"use client";

import { recordAcceptance } from "@/src/lib/record-acceptance";
import { T, useSiteText } from "@/src/components/website/site-text";
import { useSearchParams } from "next/navigation";
import { ChangeEvent, FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { X, Zap, Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import {
  AUTH_API_BASE_URL,
  BUSINESS_AUTH_API_BASE_URL,
  PAYMENTS_API_BASE_URL,
  RECAPTCHA_SITE_KEY,
  STARTER_ANNUAL_PLAN_CODE,
  STARTER_MONTHLY_PLAN_CODE,
  FREE_TRIAL_PLAN_CODE,
  BUSINESS_ENTRY_ANNUAL_PLAN_CODE,
  BUSINESS_ENTRY_MONTHLY_PLAN_CODE,
  BUSINESS_STANDARD_ANNUAL_PLAN_CODE,
  BUSINESS_STANDARD_MONTHLY_PLAN_CODE,
  ENTERPRISE_ANNUAL_PLAN_CODE,
  ADDON_PLAN_CODES,
  buildPublicApiUrl,
} from "@/src/config/public-env";
import { usePlanCodes } from "@/src/hooks/use-plan-codes";
import {
  AUTH_USER_KEY,
  AUTH_TOKEN_KEY,
  BUSINESS_CHECKOUT_REDIRECT_URL,
  DEVELOPER_LOGIN_URL,
  decodeJwtPayload,
  findAccountType,
  persistWebsiteLogin,
} from "@/src/features/auth/website-auth";
import { requestPasswordReset, submitSignin, submitBusinessSignin } from "@/src/services/website-auth-service";
import { parsePlanFeatures } from "@/src/lib/plan-features";
import type { ApiResponse, ListData, PlanRow } from "@/src/types/admin-api";
import DeveloperRegistrationForm from "@/src/components/auth/developer-registration-form";
import BusinessRegistrationForm from "@/src/components/auth/business-registration-form";
import SocialAuthButtons from "@/src/components/website/social-auth-buttons";
import PolicyModalTrigger from "@/src/components/website/policy-modal-trigger";

const API_URL = buildPublicApiUrl(PAYMENTS_API_BASE_URL, "/plans/getSubscriptionPlans");
const PLAN_CONTENT_API_URL = "/api/plans";
type BillingPeriod = "monthly" | "annually";

type LoginForm = {
  username: string;
  password: string;
};

type ModalView = "login" | "reset" | "login-success";

type CheckoutTarget =
  | {
    type: "plan";
    code: string;
    kind: "developer" | "business";
  }
  | {
    type: "addon";
    code: string;
    kind: "developer" | "business";
  };

interface ApiPlan {
  plan_code?: string;
  addon_code?: string;
  name: string;
  price: number | string;
  recurring_price?: number | string | null;
  actual_cost?: number | string | null;
  promotional_cost?: number | string | null;
  description?: string;
  interval?: number;
  interval_unit?: string;
  annual_billing?: number | string | null;
}

interface PricingApiResponse {
  code: number;
  plans: ApiPlan[];
  addons_packs: ApiPlan[];
}

interface ExecutionOption {
  id: string;
  label: string;
  monthlyPlanCode: string;
  annualPlanCode: string;
  tokens: string;
}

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

function SkeletonBlock({ className }: { className: string }) {
  return <div className={`animate-pulse rounded-full bg-[var(--wz-tint)] ${className}`} />;
}

function parseApiPrice(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const parsed = Number(value);

  return Number.isFinite(parsed) ? parsed : null;
}

function normalizePlanCode(value: string | null | undefined) {
  return value?.trim().toUpperCase() ?? "";
}

function stripEnvSuffix(code: string): string {
  return code.replace(/_(DEV|TEST|PROD|STAGING)$/i, "");
}

function normalizePlanName(value: string | null | undefined) {
  return value?.trim().toUpperCase().replace(/\s+/g, " ") ?? "";
}

function isCustomAddonPlan(addon: ApiPlan) {
  const name = normalizePlanName(addon.name);
  const code = normalizePlanCode(addon.addon_code ?? addon.plan_code);

  return name.includes("CUSTOM") || code.includes("CUSTOM");
}

function getStandardAddonPackKey(addon: ApiPlan) {
  const normalizedCode = normalizePlanCode(addon.addon_code ?? addon.plan_code);
  const normalizedName = normalizePlanName(addon.name);

  if (
    normalizedCode.includes("10000") ||
    normalizedName.includes("10000") ||
    normalizedName.includes("10,000")
  ) {
    return "10000";
  }

  if (
    normalizedCode.includes("5000") ||
    normalizedName.includes("5000") ||
    normalizedName.includes("5,000")
  ) {
    return "5000";
  }

  if (
    normalizedCode.includes("1000") ||
    normalizedName.includes("1000") ||
    normalizedName.includes("1,000")
  ) {
    return "1000";
  }

  return null;
}

function getStandardAddonPackKeyFromCode(code: string) {
  const normalizedCode = normalizePlanCode(code);

  if (normalizedCode.includes("10000")) {
    return "10000";
  }

  if (normalizedCode.includes("5000")) {
    return "5000";
  }

  if (normalizedCode.includes("1000")) {
    return "1000";
  }

  return null;
}

function getPlanDisplayPrice(plan: ApiPlan | null | undefined) {
  return (
    parseApiPrice(plan?.promotional_cost) ??
    parseApiPrice(plan?.price) ??
    parseApiPrice(plan?.recurring_price)
  );
}

function getPlanComparePrice(plan: ApiPlan | null | undefined) {
  return parseApiPrice(plan?.actual_cost);
}

function FeatureList({ items }: { items: string[] }) {
  if (!items.length) {
    return null;
  }

  return (
    <ul className="space-y-1 md:space-y-2 text-sm text-[var(--wz-mute)] flex-1">
      {items.map((item, i) => (
        <li key={`${item}-${i}`} className="flex items-start gap-3">
          <svg
            className="w-5 h-5 text-[#50D890] shrink-0 mt-0.5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M5 13l4 4L19 7"
            />
          </svg>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function getStoredWebsiteAuthToken() {
  if (typeof window === "undefined") {
    return "";
  }

  return window.localStorage.getItem(AUTH_TOKEN_KEY)?.trim() ?? "";
}

function getStoredWebsiteUser() {
  if (typeof window === "undefined") {
    return null;
  }

  const raw = window.localStorage.getItem(AUTH_USER_KEY);

  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as {
      email?: string;
      username?: string;
      display_name?: string;
      zoho_customer_id?: string;
      org_id?: string;
      user_type?: string;
    };
  } catch {
    return null;
  }
}

const PENDING_ZOHO_VALUES = ["", "pending", "pending_api_sync"];

function isPendingZohoId(value: string | undefined | null): boolean {
  return PENDING_ZOHO_VALUES.includes((value ?? "").trim());
}

function readZohoIdFromStoredData(): { zohoCustomerId: string; email: string; name: string } {
  const storedUser = getStoredWebsiteUser();
  const token = getStoredWebsiteAuthToken();
  const tokenPayload = token ? decodeJwtPayload(token) : null;

  const readField = (key: string): string => {
    const fromUser = storedUser?.[key as keyof typeof storedUser];
    if (typeof fromUser === "string" && fromUser.trim()) {
      return fromUser.trim();
    }

    const fromToken = tokenPayload?.[key];
    return typeof fromToken === "string" ? fromToken.trim() : "";
  };

  const email = readField("email");
  const name = readField("display_name") || readField("username") || email;

  return {
    zohoCustomerId: readField("zoho_customer_id"),
    email,
    name,
  };
}

async function refreshZohoCustomerId(kind: "developer" | "business" = "developer"): Promise<{
  zohoCustomerId: string;
  email: string;
  name: string;
}> {
  const current = readZohoIdFromStoredData();

  if (!isPendingZohoId(current.zohoCustomerId)) {
    return current;
  }

  const token = getStoredWebsiteAuthToken();
  if (!token && !current.email) {
    return current;
  }

  const isBusinessUser = kind === "business" || Boolean(getStoredWebsiteUser()?.org_id);
  const meBaseUrl = isBusinessUser ? BUSINESS_AUTH_API_BASE_URL : AUTH_API_BASE_URL;

  try {
    const response = await fetch(buildPublicApiUrl(meBaseUrl, "/me"), {
      method: "GET",
      headers: token
        ? {
            Authorization: `Bearer ${token}`,
          }
        : undefined,
      credentials: "include",
      cache: "no-store",
    });

    if (!response.ok) {
      return current;
    }

    const payload = (await response.json().catch(() => null)) as Record<string, unknown> | null;
    if (!payload) {
      return current;
    }

    const containers: Record<string, unknown>[] = [payload];
    for (const key of ["data", "user", "result", "profile"]) {
      const nested = payload[key];
      if (typeof nested === "object" && nested !== null && !Array.isArray(nested)) {
        containers.push(nested as Record<string, unknown>);
      }
    }

    const pickString = (key: string): string => {
      for (const container of containers) {
        const value = container[key];
        if (typeof value === "string" && value.trim()) {
          return value.trim();
        }
      }
      return "";
    };

    const freshZohoId = pickString("zoho_customer_id");
    const freshEmail = pickString("email");
    const freshName =
      pickString("display_name") || pickString("first_name") || pickString("name") || freshEmail;

    if (freshZohoId || freshEmail) {
      const raw = window.localStorage.getItem(AUTH_USER_KEY);
      let stored: Record<string, unknown> = {};
      try {
        stored = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
      } catch {
        stored = {};
      }

      if (freshZohoId) {
        stored.zoho_customer_id = freshZohoId;
      }
      if (freshEmail && !stored.email) {
        stored.email = freshEmail;
      }
      if (freshName && !stored.display_name) {
        stored.display_name = freshName;
      }

      window.localStorage.setItem(AUTH_USER_KEY, JSON.stringify(stored));
      window.dispatchEvent(new Event("wiiz-auth-changed"));
    }

    return {
      zohoCustomerId: freshZohoId || current.zohoCustomerId,
      email: freshEmail || current.email,
      name: freshName || current.name,
    };
  } catch {
    return current;
  }
}

function hasStoredWebsiteSession() {
  const authToken = getStoredWebsiteAuthToken();
  const storedUser = getStoredWebsiteUser();

  return Boolean(authToken || storedUser?.email?.trim());
}

function getCheckoutRedirectUrl(kind: "developer" | "business"): string {
  return kind === "business" ? BUSINESS_CHECKOUT_REDIRECT_URL : DEVELOPER_LOGIN_URL;
}

export default function PricingPage() {
  const tx = useSiteText();
  const { loading: planCodesLoading, codes: dynamicPlanCodes } = usePlanCodes();

  const fallbackCodes: Record<string, string> = useMemo(
    () => ({
      STARTER_MONTHLY: STARTER_MONTHLY_PLAN_CODE,
      STARTER_ANNUAL: STARTER_ANNUAL_PLAN_CODE,
      FREE_TRIAL: FREE_TRIAL_PLAN_CODE,
      BUSINESS_ENTRY_MONTHLY: BUSINESS_ENTRY_MONTHLY_PLAN_CODE,
      BUSINESS_ENTRY_ANNUAL: BUSINESS_ENTRY_ANNUAL_PLAN_CODE,
      BUSINESS_STANDARD_MONTHLY: BUSINESS_STANDARD_MONTHLY_PLAN_CODE,
      BUSINESS_STANDARD_ANNUAL: BUSINESS_STANDARD_ANNUAL_PLAN_CODE,
      ENTERPRISE_ANNUAL: ENTERPRISE_ANNUAL_PLAN_CODE,
    }),
    []
  );

  const planCode = useCallback(
    (key: string): string =>
      (dynamicPlanCodes && dynamicPlanCodes[key]) || fallbackCodes[key] || "",
    [dynamicPlanCodes, fallbackCodes]
  );
  const [billingPeriod, setBillingPeriod] = useState<BillingPeriod>("monthly");
  const [plansData, setPlansData] = useState<PricingApiResponse | null>(null);
  const [planContentRows, setPlanContentRows] = useState<PlanRow[]>([]);
  const [isWebsiteAuthenticated, setIsWebsiteAuthenticated] = useState(false);
  const [hasClientSession, setHasClientSession] = useState(false);
  const [pricingError, setPricingError] = useState("");
  const [purchaseError, setPurchaseError] = useState("");
  const [purchaseSuccessMessage, setPurchaseSuccessMessage] = useState("");
  const [isLoadingPricing, setIsLoadingPricing] = useState(true);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [modalView, setModalView] = useState<ModalView>("login");
  const [loginForm, setLoginForm] = useState<LoginForm>({
    username: "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState("");
  const searchParams = useSearchParams();
  useEffect(() => {
    const error = searchParams.get("error");
    if (error) setLoginError(decodeURIComponent(error));
  }, [searchParams]);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetError, setResetError] = useState("");
  const [resetSuccessMessage, setResetSuccessMessage] = useState("");
  const [isSendingResetLink, setIsSendingResetLink] = useState(false);
  const [isStartingCheckout, setIsStartingCheckout] = useState(false);
  const [pendingCheckoutTarget, setPendingCheckoutTarget] = useState<CheckoutTarget | null>(null);
  const [pendingRegistrationType, setPendingRegistrationType] = useState<"developer" | "business">("developer");
  const [recaptchaToken, setRecaptchaToken] = useState("");
  const [recaptchaLoaded, setRecaptchaLoaded] = useState(false);
  const recaptchaContainerRef = useRef<HTMLDivElement | null>(null);
  const recaptchaWidgetIdRef = useRef<number | null>(null);

  const [registrationModal, setRegistrationModal] = useState<{
    isOpen: boolean;
    userType: "developer" | "business";
    planId: number;
    planName: string;
  }>({
    isOpen: false,
    userType: "developer",
    planId: 1,
    planName: "Starter Plan",
  });

  const openRegistrationModal = (
    userType: "developer" | "business",
    planId: number,
    planName: string
  ) => {
    setRegistrationModal({ isOpen: true, userType, planId, planName });
  };

  const closeRegistrationModal = () => {
    setRegistrationModal((prev) => ({ ...prev, isOpen: false }));
  };

  const executionOptions: ExecutionOption[] = useMemo(() => [
    {
      id: "50k",
      label: "Business Entry",
      monthlyPlanCode: planCode('BUSINESS_ENTRY_MONTHLY'),
      annualPlanCode: planCode('BUSINESS_ENTRY_ANNUAL'),
      tokens: "50,000 Tokens (Monthly)",
    },
    {
      id: "100k",
      label: "Business Standard",
      monthlyPlanCode: planCode('BUSINESS_STANDARD_MONTHLY'),
      annualPlanCode: planCode('BUSINESS_STANDARD_ANNUAL'),
      tokens: "100,000 Tokens (Monthly)",
    },
  ], [planCode]);

  const [selectedExecutionId, setSelectedExecutionId] = useState<"50k" | "100k">("50k");

  const selectedExecution = useMemo(() => executionOptions.find(o => o.id === selectedExecutionId) ?? executionOptions[0], [executionOptions, selectedExecutionId]);

  const markRecaptchaAsLoaded = () => {
    if (window.grecaptcha && typeof window.grecaptcha.render === "function") {
      setRecaptchaLoaded(true);
    }
  };

  useEffect(() => {
    let isMounted = true;

    const syncAuthState = async () => {
      try {
        const authToken = getStoredWebsiteAuthToken();
        const hasStoredSession = hasStoredWebsiteSession();
        setHasClientSession(hasStoredSession);
        const response = await fetch("/api/auth/session", {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          headers: authToken
            ? {
              Authorization: `Bearer ${authToken}`,
            }
            : undefined,
        });

        if (!isMounted) {
          return;
        }

        setIsWebsiteAuthenticated(response.ok || hasStoredSession);
      } catch {
        if (!isMounted) {
          return;
        }

        const hasStoredSession = hasStoredWebsiteSession();
        setHasClientSession(hasStoredSession);
        setIsWebsiteAuthenticated(hasStoredSession);
      }
    };

    void syncAuthState();

    const handleAuthChange = () => {
      void syncAuthState();
    };

    window.addEventListener("wiiz-auth-changed", handleAuthChange);

    return () => {
      isMounted = false;
      window.removeEventListener("wiiz-auth-changed", handleAuthChange);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const successKeys = [
      "checkout_status",
      "payment_status",
      "purchase_status",
      "status",
      "success",
    ];
    const successValues = new Set([
      "1",
      "true",
      "success",
      "succeeded",
      "paid",
      "completed",
    ]);

    const isSuccessfulCheckout = successKeys.some((key) => {
      const value = params.get(key)?.trim().toLowerCase();
      return Boolean(value && successValues.has(value));
    });

    if (!isSuccessfulCheckout) {
      return;
    }

    const message =
      params.get("message")?.trim() ||
      params.get("success_message")?.trim() ||
      params.get("response_message")?.trim() ||
      "Purchase successful. Your subscription has been activated.";

    setPurchaseError("");
    setPurchaseSuccessMessage(message);
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadPricing = async () => {
      try {
        const [pricingResponse, planContentResponse] = await Promise.all([
          fetch(API_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ plan_code: "" }),
          }),
          fetch(PLAN_CONTENT_API_URL, {
            method: "GET",
            cache: "no-store",
          }),
        ]);

        const rawResponse = await pricingResponse.text();
        const data = JSON.parse(rawResponse) as PricingApiResponse;

        if (data.code !== 0) {
          throw new Error("Unable to load pricing plans.");
        }

        data.plans.forEach((plan) => {
          plan.plan_code = plan.plan_code?.trim();
          plan.price =
            parseApiPrice(plan.promotional_cost) ??
            parseApiPrice(plan.price) ??
            parseApiPrice(plan.recurring_price) ??
            0;
          plan.recurring_price = parseApiPrice(plan.recurring_price);
          plan.actual_cost = parseApiPrice(plan.actual_cost);
          plan.promotional_cost = parseApiPrice(plan.promotional_cost);
          plan.annual_billing = parseApiPrice(plan.annual_billing);
        });

        data.addons_packs.forEach((addon) => {
          addon.addon_code = addon.addon_code?.trim();
          addon.plan_code = addon.plan_code?.trim();
          addon.price =
            parseApiPrice(addon.promotional_cost) ??
            parseApiPrice(addon.price) ??
            parseApiPrice(addon.recurring_price) ??
            0;
          addon.recurring_price = parseApiPrice(addon.recurring_price);
          addon.actual_cost = parseApiPrice(addon.actual_cost);
          addon.promotional_cost = parseApiPrice(addon.promotional_cost);
        });

        let planContentData: PlanRow[] = [];

        if (planContentResponse.ok) {
          const payload = (await planContentResponse.json()) as ApiResponse<ListData<PlanRow>>;
          planContentData = payload.success && payload.data ? payload.data.result : [];
        }

        if (isMounted) {
          setPlansData(data);
          setPlanContentRows(planContentData);
          setPricingError("");
        }
      } catch (error) {
        if (isMounted) {
          setPricingError(
            error instanceof Error
              ? error.message
              : "Unable to load pricing plans.",
          );
          setPlansData(null);
          setPlanContentRows([]);
        }
      } finally {
        if (isMounted) {
          setIsLoadingPricing(false);
        }
      }
    };

    void loadPricing();

    return () => {
      isMounted = false;
    };
  }, []);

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

  useEffect(() => {
    if (
      !loginModalOpen ||
      modalView !== "login" ||
      !recaptchaLoaded ||
      !recaptchaContainerRef.current ||
      recaptchaWidgetIdRef.current !== null
    ) {
      return;
    }

    const renderRecaptcha = () => {
      if (
        !window.grecaptcha ||
        typeof window.grecaptcha.render !== "function" ||
        !recaptchaContainerRef.current
      ) {
        return;
      }

      recaptchaWidgetIdRef.current = window.grecaptcha.render(recaptchaContainerRef.current, {
        sitekey: RECAPTCHA_SITE_KEY,
        callback: (token: string) => {
          setRecaptchaToken(token);
          setLoginError("");
        },
        "expired-callback": () => {
          setRecaptchaToken("");
        },
        "error-callback": () => {
          setRecaptchaToken("");
          setLoginError("reCAPTCHA could not be verified. Please try again.");
        },
      });
    };

    if (typeof window.grecaptcha?.ready === "function") {
      window.grecaptcha.ready(renderRecaptcha);
      return;
    }

    renderRecaptcha();
  }, [loginModalOpen, modalView, recaptchaLoaded]);

  useEffect(() => {
    if (!loginModalOpen) {
      document.body.style.overflow = "";
      return;
    }

    const previousOverflow = document.body.style.overflow;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeLoginModal();
      }
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [loginModalOpen]);

  // CMS rows first — these are the source of truth for which plan code each
  // card publishes, so prices and checkout always agree.
  const planContentByCode = useMemo(
    () => {
      const map = new Map<string, PlanRow>();
      for (const row of planContentRows) {
        const keys = [row.planCode, row.monthlyPlanCode, row.annualPlanCode].filter(
          (value): value is string => Boolean(value?.trim()),
        );
        for (const raw of keys) {
          const key = raw.trim().toUpperCase();
          map.set(key, row);
          // Also index without env suffix for cross-environment matching
          const baseKey = stripEnvSuffix(key);
          if (baseKey !== key) {
            map.set(baseKey, row);
          }
        }
      }
      return map;
    },
    [planContentRows],
  );

  const pickCardRow = useCallback(
    (rows: PlanRow[]) => {
      if (rows.length > 1 && plansData) {
        const priced = rows.find((row) => {
          const code = row.monthlyPlanCode || row.planCode;
          if (!code) return false;
          const plan = plansData.plans.find(
            (p) => normalizePlanCode(p.plan_code) === normalizePlanCode(code),
          );
          const price = getPlanDisplayPrice(plan);
          return price !== null && price > 0;
        });
        if (priced) return priced;
      }
      return rows[0] ?? null;
    },
    [plansData],
  );

  const developerPlanRow = useMemo(() => {
    return pickCardRow(planContentRows.filter((row) => row.cardType === "developer" && row.show)) ?? pickCardRow(planContentRows.filter((row) => row.isDeveloper && row.show));
  }, [planContentRows, pickCardRow]);

  const businessPlanRow = useMemo(() => {
    return pickCardRow(planContentRows.filter((row) => row.cardType === "business" && row.show)) ?? pickCardRow(planContentRows.filter((row) => row.isBusiness && row.show));
  }, [planContentRows, pickCardRow]);

  const enterprisePlanRow = useMemo(() => {
    return planContentRows.find((row) => row.cardType === "enterprise_custom" && row.show) ?? null;
  }, [planContentRows]);

  // Prefer the plan code bound on the CMS developer card, then fall back to
  // the env/plan_codes defaults so pricing still renders before CMS loads.
  const starterMonthlyPlan = useMemo(
    () => {
      const wanted = developerPlanRow?.monthlyPlanCode || developerPlanRow?.planCode || planCode('STARTER_MONTHLY');
      if (!wanted) return null;
      return plansData?.plans.find(
        (plan) => normalizePlanCode(plan.plan_code) === normalizePlanCode(wanted),
      ) ?? null;
    },
    [plansData, developerPlanRow, planCodesLoading, dynamicPlanCodes],
  );

  const starterAnnualPlan = useMemo(
    () => {
      const wanted = developerPlanRow?.annualPlanCode || planCode('STARTER_ANNUAL');
      if (!wanted) return null;
      return plansData?.plans.find(
        (plan) => normalizePlanCode(plan.plan_code) === normalizePlanCode(wanted),
      ) ?? null;
    },
    [plansData, developerPlanRow, planCodesLoading, dynamicPlanCodes],
  );

  const freeTrialPlan = useMemo(
    () =>
      plansData?.plans.find(
        (plan) => normalizePlanCode(plan.plan_code) === normalizePlanCode(planCode('FREE_TRIAL')),
      ) ?? null,
    [plansData, planCodesLoading, dynamicPlanCodes],
  );

  const starterMonthlyComparePrice = useMemo(
    () => getPlanComparePrice(starterMonthlyPlan),
    [starterMonthlyPlan],
  );

  const starterAnnualComparePrice = useMemo(
    () => getPlanComparePrice(starterAnnualPlan),
    [starterAnnualPlan],
  );

  const addonPlans = useMemo(
    () => {
      const addonCodeSet = new Set(ADDON_PLAN_CODES.map((code) => normalizePlanCode(code)));
      const matchedAddons = new Map<string, ApiPlan>();

      for (const addon of plansData?.addons_packs ?? []) {
        if (isCustomAddonPlan(addon)) {
          continue;
        }

        const normalizedCode = normalizePlanCode(addon.addon_code ?? addon.plan_code);

        if (addonCodeSet.has(normalizedCode)) {
          matchedAddons.set(normalizedCode, addon);
          continue;
        }

        const fallbackKey = getStandardAddonPackKey(addon);

        if (fallbackKey) {
          matchedAddons.set(fallbackKey, addon);
        }
      }

      return ADDON_PLAN_CODES.map((code) => {
        const normalizedCode = normalizePlanCode(code);
        const fallbackKey = getStandardAddonPackKeyFromCode(code);
        return matchedAddons.get(normalizedCode) ?? (fallbackKey ? matchedAddons.get(fallbackKey) : undefined);
      }).filter((addon): addon is ApiPlan => Boolean(addon));
    },
    [plansData],
  );

  // Prefer the plan code bound on the CMS business card, then fall back to the
  // execution/env defaults so the card still renders before CMS loads.
  const selectedBusinessMonthlyPlan = useMemo(
    () => {
      const wanted =
        businessPlanRow?.monthlyPlanCode ||
        businessPlanRow?.planCode ||
        planCode(selectedExecution.id === '50k' ? 'BUSINESS_ENTRY_MONTHLY' : 'BUSINESS_STANDARD_MONTHLY');
      if (!wanted) return null;
      return plansData?.plans.find(
        (plan) => normalizePlanCode(plan.plan_code) === normalizePlanCode(wanted),
      ) ?? null;
    },
    [plansData, businessPlanRow, selectedExecution, planCodesLoading, dynamicPlanCodes],
  );

  const selectedBusinessAnnualPlan = useMemo(
    () => {
      const wanted =
        businessPlanRow?.annualPlanCode ||
        planCode(selectedExecution.id === '50k' ? 'BUSINESS_ENTRY_ANNUAL' : 'BUSINESS_STANDARD_ANNUAL');
      if (!wanted) return null;
      return plansData?.plans.find(
        (plan) => normalizePlanCode(plan.plan_code) === normalizePlanCode(wanted),
      ) ?? null;
    },
    [plansData, businessPlanRow, selectedExecution, planCodesLoading, dynamicPlanCodes],
  );

  const selectedBusinessMonthlyComparePrice = useMemo(
    () => getPlanComparePrice(selectedBusinessMonthlyPlan),
    [selectedBusinessMonthlyPlan],
  );

  const selectedBusinessAnnualComparePrice = useMemo(
    () => getPlanComparePrice(selectedBusinessAnnualPlan),
    [selectedBusinessAnnualPlan],
  );

  const freeTrialPlanContent = useMemo(() => {
    const k = planCode('FREE_TRIAL');
    if (!k) return null;
    return planContentByCode.get(k.trim().toUpperCase()) ?? planContentByCode.get(stripEnvSuffix(k.trim().toUpperCase())) ?? null;
  }, [planContentByCode, planCodesLoading, dynamicPlanCodes]);

  const selectedBusinessPlanContent = useMemo(() => {
    return businessPlanRow;
  }, [businessPlanRow]);

  // Each card is conditional on its row, so the row itself is the content
  // source. A plan-code lookup can never work for enterprise cards — they are
  // not bound to a plan code (they render "Custom"), which left the CMS
  // description and features blank on the public page.
  const starterPlanContent = useMemo(() => {
    return developerPlanRow;
  }, [developerPlanRow]);

  const enterprisePlanContent = useMemo(() => {
    return enterprisePlanRow;
  }, [enterprisePlanRow]);

  const starterHighlightedFeatures = useMemo(() => {
    return parsePlanFeatures(starterPlanContent?.highlightedFeatures);
  }, [starterPlanContent]);

  const starterPlanFeatures = useMemo(() => {
    return parsePlanFeatures(starterPlanContent?.features);
  }, [starterPlanContent]);

  const businessHighlightedFeatures = useMemo(() => {
    return parsePlanFeatures(selectedBusinessPlanContent?.highlightedFeatures);
  }, [selectedBusinessPlanContent]);

  const businessPlanFeatures = useMemo(() => {
    return parsePlanFeatures(selectedBusinessPlanContent?.features);
  }, [selectedBusinessPlanContent]);

  const freeTrialHighlightedFeatures = useMemo(() => {
    return parsePlanFeatures(freeTrialPlanContent?.highlightedFeatures);
  }, [freeTrialPlanContent]);

  const freeTrialPlanFeatures = useMemo(() => {
    return parsePlanFeatures(freeTrialPlanContent?.features);
  }, [freeTrialPlanContent]);

  const enterpriseHighlightedFeatures = useMemo(() => {
    return parsePlanFeatures(enterprisePlanContent?.highlightedFeatures);
  }, [enterprisePlanContent]);

  const enterprisePlanFeatures = useMemo(() => {
    return parsePlanFeatures(enterprisePlanContent?.features);
  }, [enterprisePlanContent]);

  const selectedStarterPlanCode =
    billingPeriod === "annually" ? planCode('STARTER_ANNUAL') : planCode('STARTER_MONTHLY');

  // Single source of truth for what the checkout URL will carry.
  // Priority: CMS binding for the selected period -> env/plan_codes fallback.
  const selectedDeveloperPlanCode = useMemo(() => {
    const cmsMonthly = developerPlanRow?.monthlyPlanCode || developerPlanRow?.planCode;
    const cmsAnnual = developerPlanRow?.annualPlanCode;
    return (
      (billingPeriod === "annually" ? cmsAnnual : cmsMonthly) ||
      (billingPeriod === "annually" ? planCode('STARTER_ANNUAL') : planCode('STARTER_MONTHLY')) ||
      selectedStarterPlanCode
    );
  }, [developerPlanRow, billingPeriod, planCode, selectedStarterPlanCode]);

  const selectedBusinessPlanCode = useMemo(() => {
    const cmsMonthly = businessPlanRow?.monthlyPlanCode || businessPlanRow?.planCode;
    const cmsAnnual = businessPlanRow?.annualPlanCode;
    return (
      (billingPeriod === "annually" ? cmsAnnual : cmsMonthly) ||
      (billingPeriod === "annually" ? selectedExecution.annualPlanCode : selectedExecution.monthlyPlanCode)
    );
  }, [businessPlanRow, billingPeriod, selectedExecution]);

  const selectedStarterPlan =
    billingPeriod === "annually" ? starterAnnualPlan : starterMonthlyPlan;

  const selectedStarterComparePrice =
    billingPeriod === "annually" ? starterAnnualComparePrice : starterMonthlyComparePrice;

  const selectedBusinessPlan =
    billingPeriod === "annually" ? selectedBusinessAnnualPlan : selectedBusinessMonthlyPlan;

  const selectedBusinessComparePrice =
    billingPeriod === "annually"
      ? selectedBusinessAnnualComparePrice
      : selectedBusinessMonthlyComparePrice;

  const getPrice = (
    monthlyPrice: number | null,
    annualPrice?: number | null,
  ): number | null => {
    if (monthlyPrice === null && annualPrice === null) return null;
    if (monthlyPrice === 0) return 0;
    if (billingPeriod === "annually") {
      if (annualPrice === null || annualPrice === undefined) {
        return monthlyPrice;
      }

      return Math.round((annualPrice / 12) * 100) / 100;
    }
    return monthlyPrice;
  };

  const displayPrice = (
    monthlyPrice: number | null,
    annualPrice?: number | null,
  ): string => {
    const price = getPrice(monthlyPrice, annualPrice);
    if (price === null) return "Custom";
    if (price === 0) return "$0";
    return `$${price.toFixed(2)}`;
  };

  const getAnnualBillingNote = (annualPrice?: number | null): string | null => {
    if (billingPeriod !== "annually" || annualPrice === null || annualPrice === undefined) {
      return null;
    }

    return `Billed annually at $${annualPrice.toFixed(2)}/year`;
  };

  const getPlanCardAnimationStyle = () => ({
    animation: "pricingCardReveal 720ms cubic-bezier(0.16, 1, 0.3, 1) both",
  });

  const resetRecaptchaWidget = () => {
    setRecaptchaToken("");

    if (window.grecaptcha && recaptchaWidgetIdRef.current !== null) {
      window.grecaptcha.reset(recaptchaWidgetIdRef.current);
    }

    recaptchaWidgetIdRef.current = null;

    if (recaptchaContainerRef.current) {
      recaptchaContainerRef.current.innerHTML = "";
    }
  };

  const resetLoginState = () => {
    setLoginForm({ username: "", password: "" });
    setLoginError("");
    setIsLoggingIn(false);
    setResetEmail("");
    setResetError("");
    setResetSuccessMessage("");
    setIsSendingResetLink(false);
    setIsStartingCheckout(false);
    setModalView("login");
    resetRecaptchaWidget();
  };

  const closeLoginModal = () => {
    setLoginModalOpen(false);
    setPendingCheckoutTarget(null);
    resetLoginState();
  };

  const handleLoginChange =
    (field: keyof LoginForm) => (event: ChangeEvent<HTMLInputElement>) => {
      setLoginForm((previous) => ({
        ...previous,
        [field]: event.target.value,
      }));
    };

  const handleLoginSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!loginForm.username.trim() || !loginForm.password.trim()) {
      setLoginError("Please fill in username and password.");
      return;
    }

    if (!recaptchaToken) {
      setLoginError("Please complete the reCAPTCHA.");
      return;
    }

    setIsLoggingIn(true);
    setLoginError("");

    const data = {
      username: loginForm.username.trim(),
      password: loginForm.password,
      recaptcha_token: recaptchaToken,
    };

    try {
      const storedAccountType = findAccountType(getStoredWebsiteUser());
      const businessLoginIntent =
        pendingRegistrationType === "business" ||
        pendingCheckoutTarget?.kind === "business" ||
        (storedAccountType
          ? storedAccountType === "business"
          : Boolean(getStoredWebsiteUser()?.org_id));

      const signin = businessLoginIntent ? submitBusinessSignin : submitSignin;

      const responseData = await signin(data);

      if (!responseData?.success) {
        throw new Error(responseData?.message || "Unable to log in right now.");
      }

      const pendingTarget = pendingCheckoutTarget;

      persistWebsiteLogin(
        responseData as Record<string, unknown>,
        businessLoginIntent ? "business" : "developer",
      );
      setIsWebsiteAuthenticated(true);
      setHasClientSession(true);
      setLoginError("");
      setPendingCheckoutTarget(null);

      if (pendingTarget) {
        setLoginModalOpen(false);
        resetLoginState();
        void startCheckout(pendingTarget);
        return;
      }

      setModalView("login-success");
    } catch (error) {
      setLoginError(
        error instanceof Error ? error.message : "Unable to log in right now.",
      );
    } finally {
      setIsLoggingIn(false);
      setRecaptchaToken("");

      if (window.grecaptcha && recaptchaWidgetIdRef.current !== null) {
        window.grecaptcha.reset(recaptchaWidgetIdRef.current);
      }
    }
  };

  const handleResetPassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!resetEmail.trim()) {
      setResetError("Please enter your email address.");
      setResetSuccessMessage("");
      return;
    }

    setIsSendingResetLink(true);
    setResetError("");
    setResetSuccessMessage("");

    try {
      const storedAccountType = findAccountType(getStoredWebsiteUser());
      const businessResetIntent =
        pendingRegistrationType === "business" ||
        pendingCheckoutTarget?.kind === "business" ||
        (storedAccountType
          ? storedAccountType === "business"
          : Boolean(getStoredWebsiteUser()?.org_id));

      const responseData = await requestPasswordReset(
        { email: resetEmail.trim() },
        businessResetIntent ? "business" : "developer",
      );

      if (!responseData?.success) {
        throw new Error(responseData?.message || "Unable to send the password reset link.");
      }

      setResetSuccessMessage(
        responseData.message || "Password reset link sent to your email",
      );
      setResetError("");
    } catch (error) {
      setResetError(
        error instanceof Error
          ? error.message
          : "Unable to send the password reset link right now.",
      );
      setResetSuccessMessage("");
    } finally {
      setIsSendingResetLink(false);
    }
  };

  const switchToResetView = () => {
    setLoginError("");
    setResetError("");
    setResetSuccessMessage("");
    setModalView("reset");
    resetRecaptchaWidget();
  };

  const switchToLoginView = () => {
    setResetError("");
    setResetSuccessMessage("");
    setLoginError("");
    setModalView("login");
    resetRecaptchaWidget();
  };

  const startCheckout = async (target: CheckoutTarget, useModalError = false) => {
    if (useModalError) {
      setLoginError("");
    } else {
      setPurchaseError("");
    }

    setIsStartingCheckout(true);

    try {
      let { zohoCustomerId, email: customerEmail, name: customerName } = readZohoIdFromStoredData();

      if (isPendingZohoId(zohoCustomerId)) {
        const refreshed = await refreshZohoCustomerId(target.kind);
        zohoCustomerId = refreshed.zohoCustomerId;
        if (!customerEmail) {
          customerEmail = refreshed.email;
        }
        if (!customerName) {
          customerName = refreshed.name;
        }
      }

      if (isPendingZohoId(zohoCustomerId)) {
        throw new Error("Your account is still being synchronized with our payment provider. Please try again in a few seconds.");
      }

      if (!customerEmail) {
        throw new Error("User email is missing. Please log in again.");
      }

      if (!customerName) {
        customerName = customerEmail;
      }

      const params = new URLSearchParams({
         zoho_customer_id: zohoCustomerId,
         customer_name: customerName,
         customer_email: customerEmail,
         plan_code: target.code,
         redirect_url: getCheckoutRedirectUrl(target.kind),
         onerror_url: window.location.href,
       });

      const checkoutUrl = `${buildPublicApiUrl(PAYMENTS_API_BASE_URL, "/payments/checkOut")}?${params.toString()}`;

      setPendingCheckoutTarget(null);
      recordAcceptance({
        event: "checkout_started", email: customerEmail, name: customerName,
        accountType: target.kind, plan: target.code, method: target.type, ticked: false,
      });
      window.location.assign(checkoutUrl);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unable to start checkout.";

      if (useModalError) {
        setLoginError(message);
      } else {
        setPurchaseError(message);
      }
    } finally {
      setIsStartingCheckout(false);
    }
  };

  const handlePurchasePlan = () => {
    const target: CheckoutTarget = {
      type: "plan",
      code: selectedDeveloperPlanCode,
      kind: "developer",
    };

    if (!isWebsiteAuthenticated && !hasClientSession) {
      setPendingCheckoutTarget(target);
      setPendingRegistrationType("developer");
      setLoginModalOpen(true);
      return;
    }

    void startCheckout(target);
  };

  const handlePurchaseBusinessPlan = () => {
    const target: CheckoutTarget = {
      type: "plan",
      code: selectedBusinessPlanCode,
      kind: "business",
    };

    if (!isWebsiteAuthenticated && !hasClientSession) {
      setPendingCheckoutTarget(target);
      setPendingRegistrationType("business");
      setLoginModalOpen(true);
      return;
    }

    void startCheckout(target);
  };

  const handlePurchaseAddon = (addonCode: string) => {
    const target: CheckoutTarget = {
      type: "addon",
      code: addonCode,
      kind: "business",
    };

    if (!isWebsiteAuthenticated && !hasClientSession) {
      setPendingCheckoutTarget(target);
      setPendingRegistrationType("business");
      setLoginModalOpen(true);
      return;
    }

    void startCheckout(target);
  };

  return (
    <main>
      <section className="relative bg-[var(--wz-soft)] pb-8 md:pb-12 px-4 sm:px-6 lg:px-8 font-sans overflow-hidden">

          <div className="wz-lightbanner wz-pagehero wz-edge-b -mx-4 sm:-mx-6 lg:-mx-8 px-4 text-center mb-8 md:mb-10">
            <div className="w-full">
            <h2 className="text-2xl md:text-4xl font-bold text-[var(--wz-navy)] mb-2 md:mb-4 tracking-tight" ><T k="pricing.afb84229" d={"Product Plans & Pricing"} hl /></h2>
            <p className="text-[var(--wz-mute)] text-base md:text-lg" ><T k="pricing.4e1de533" d={"Explore and Adopt, we will support you as you grow on the Agentic AI Journey"} /></p>

            {loginError ? (
              <div className="mb-4 flex items-start gap-3 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
                <span className="flex-1">{loginError}</span>
                <button
                  type="button"
                  onClick={() => {
                    setLoginError("");
                    const url = new URL(window.location.href);
                    url.searchParams.delete("error");
                    window.history.replaceState({}, "", url.toString());
                  }}
                  className="text-red-700 hover:text-[var(--wz-blue)]"
                  aria-label={tx("pricing.bbfa773e", "Close")}
                >
                  ×
                </button>
              </div>
            ) : null}

            <div className="inline-flex items-center mt-4 md:mt-8 bg-white border border-[var(--wz-line)] rounded-full p-1 shadow-lg transition-all" >
              <button
                onClick={() => setBillingPeriod("monthly")}
                className={`px-4 md:px-6 py-2 rounded-full text-sm shadow-md transition-all duration-300 ${billingPeriod === "monthly"
                    ? "text-white bg-[var(--wz-blue)]"
                    : "bg-transparent text-[var(--wz-mute)] hover:text-[var(--wz-blue)]"
                  }`}
              ><T k="pricing.d31edb7b" d={"Monthly"} /></button>
              <button
                onClick={() => setBillingPeriod("annually")}
                className={`px-4 md:px-6 py-2 rounded-full text-sm transition-all duration-300 flex items-center gap-1.5 ${billingPeriod === "annually"
                    ? "text-white bg-[var(--wz-blue)]"
                    : "bg-transparent text-[var(--wz-mute)] hover:text-[var(--wz-blue)]"
                  }`}
              ><T k="pricing.60000f68" d={"Annually"} /><span className="text-[var(--wz-blue2)] text-[0.75rem] font-medium tracking-wider"><T k="pricing.97e30436" d={"(Save 10%)"} /></span>
              </button>
            </div>

            {isLoadingPricing ? (
              <p className="mt-4 text-sm text-[var(--wz-mute)]"><T k="pricing.a34dbaa2" d={"Loading pricing..."} /></p>
            ) : null}

            {!isLoadingPricing && pricingError ? (
              <p className="mt-4 text-sm text-[var(--wz-blue2)]">{pricingError}</p>
            ) : null}

            {!isLoadingPricing && purchaseError ? (
              <p className="mt-4 text-sm text-[var(--wz-blue2)]">{purchaseError}</p>
            ) : null}

            {!isLoadingPricing && purchaseSuccessMessage ? (
              <p className="mt-4 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                {purchaseSuccessMessage}
              </p>
            ) : null}
            </div>
          </div>

        <div className="relative z-10 container mx-auto">
          <div className="flex flex-wrap justify-center gap-6 md:px-4">
            {/* Starter Plan - only show if developer plan is visible in CMS */}
          {developerPlanRow ? (
            <div
              key={`${billingPeriod}-starter`}
              style={getPlanCardAnimationStyle()}
              className="w-full md:w-[calc(50%-12px)] lg:w-[calc(33.333%-16px)] max-w-sm backdrop-blur-lg border border-[var(--wz-line)] rounded-2xl md:rounded-3xl p-6 md:p-8 flex flex-col shadow-[0_14px_36px_rgba(14,30,69,0.10)] hover:-translate-y-1 transition-transform duration-300 bg-white"
            >
              <div className="mb-1 md:mb-2">
                <h3 className="text-xl md:text-2xl font-bold text-[var(--wz-navy)]"><T k="pricing.c1b4741b" d={"WiiZ For Developer"} /></h3>
              </div>
              <div className="mb-2 md:mb-4 flex items-baseline gap-2">
                {isLoadingPricing ? (
                  <div className="flex items-end gap-2">
                    <SkeletonBlock className="h-10 w-32 md:h-12 md:w-40" />
                    <SkeletonBlock className="h-4 w-12" />
                  </div>
                ) : (
                  <>
                    <span className="text-3xl md:text-4xl font-bold text-[var(--wz-navy)]">
                      {displayPrice(getPlanDisplayPrice(selectedStarterPlan), parseApiPrice(starterAnnualPlan?.annual_billing) ?? getPlanDisplayPrice(starterAnnualPlan))}
                    </span>
                    <span className="text-[var(--wz-mute)] text-sm line-through decoration-gray-400">
                      {selectedStarterComparePrice !== null ? `${selectedStarterComparePrice.toFixed(2)}` : ""}
                    </span>
                    <span className="text-[var(--wz-mute)] text-sm"><T k="pricing.e9e0ceb5" d={"/mo"} /></span>
                  </>
                )}
              </div>
              {billingPeriod === "annually" && starterAnnualPlan ? (
                <p className="-mt-2 mb-3 text-xs text-[var(--wz-mute)]">
                  {getAnnualBillingNote(parseApiPrice(starterAnnualPlan.annual_billing) ?? getPlanDisplayPrice(starterAnnualPlan))}
                </p>
              ) : null}
              <p className="text-[var(--wz-mute)] text-sm leading-relaxed mb-3 md:mb-6 min-h-[3rem]">
                {developerPlanRow.shortDescription?.trim() || ""}
              </p>
              <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row gap-3 w-full">
                <button
                  type="button"
                  onClick={() => openRegistrationModal("developer", developerPlanRow.id, developerPlanRow.planCode || "Developer Plan")}
                  className="flex-1 whitespace-nowrap py-2.5 md:py-3.5 px-4 rounded-full border border-[var(--wz-line)] hover:border-[var(--wz-line)] bg-[var(--wz-soft)] hover:bg-[var(--wz-tint)] text-[var(--wz-navy)] font-semibold text-sm transition-all text-center"
                ><T k="pricing.11d1f91a" d={"Free Trial"} /></button>
                <button
                  type="button"
                  onClick={handlePurchasePlan}
                  disabled={isStartingCheckout}
                  data-plan-code={selectedDeveloperPlanCode}
                  className="flex-1 whitespace-nowrap py-2.5 md:py-3.5 px-4 rounded-full text-white font-semibold text-sm hover:opacity-90 transition-opacity shadow-[0_0_20px_rgba(43,87,196,0.3)] text-center disabled:cursor-not-allowed disabled:opacity-70 bg-[var(--wz-blue)]"
                >
                  {isStartingCheckout ? <T k="pricing.a7e1d420" d={"Redirecting..."} /> : <T k="pricing.da1b4d05" d={"Purchase Plan"} />}
                </button>
              </div>

              {starterHighlightedFeatures.length > 0 || starterPlanFeatures.length > 0 ? (
                <>
                  <div className="w-full h-px bg-[var(--wz-tint)] my-3"></div>
                  {starterHighlightedFeatures.map((item, i) => (
                    <p key={`${item}-${i}`} className="text-[var(--wz-blue2)] mb-1 flex text-sm md:text-base gap-2">
                      <span className="flex-shrink-0">
                        <Zap size={16} />
                      </span>
                      {item}
                    </p>
                  ))}
                  {starterPlanFeatures.length > 0 ? (
                    <>
                      <div className="w-full h-px bg-[var(--wz-tint)] my-3"></div>
                      <p className="text-xs font-bold text-[var(--wz-mute)] capitalize tracking-wider mb-4"><T k="pricing.fc338f87" d={"Features"} /></p>
                      <FeatureList items={starterPlanFeatures} />
                    </>
                  ) : null}
                </>
              ) : null}
            </div>
          ) : null}

            {/* Business Plan - only show if business plan is visible in CMS */}
            {businessPlanRow ? (
            <div
              key={`${billingPeriod}-business`}
              style={getPlanCardAnimationStyle()}
              className="w-full md:w-[calc(50%-12px)] lg:w-[calc(33.333%-16px)] max-w-sm backdrop-blur-lg border border-[var(--wz-line)] rounded-2xl md:rounded-3xl p-6 md:p-8 flex flex-col shadow-[0_14px_36px_rgba(14,30,69,0.10)] hover:-translate-y-1 transition-transform duration-300 bg-white"
            >
              <div className="mb-1 md:mb-2">
                <h3 className="text-xl md:text-2xl font-bold text-[var(--wz-navy)]"><T k="pricing.eb382a09" d={"WiiZ For Business"} /></h3>
              </div>
              <div className="mb-2 md:mb-4 flex items-baseline gap-2">
                {isLoadingPricing ? (
                  <div className="flex items-end gap-2">
                    <SkeletonBlock className="h-10 w-32 md:h-12 md:w-40" />
                    <SkeletonBlock className="h-4 w-12" />
                  </div>
                ) : (
                  <>
                    <span className="text-3xl md:text-4xl font-bold text-[var(--wz-navy)]">
                      {displayPrice(
                        getPlanDisplayPrice(selectedBusinessMonthlyPlan),
                        parseApiPrice(selectedBusinessAnnualPlan?.annual_billing) ?? getPlanDisplayPrice(selectedBusinessAnnualPlan),
                      )}
                    </span>
                    {selectedBusinessComparePrice !== null ? (
                      <span className="text-[var(--wz-mute)] text-sm line-through decoration-gray-400">
                        ${selectedBusinessComparePrice.toFixed(2)}
                      </span>
                    ) : null}
                    <span className="text-[var(--wz-mute)] text-sm"><T k="pricing.e9e0ceb5" d={"/mo"} /></span>
                  </>
                )}
              </div>
              {billingPeriod === "annually" && selectedBusinessAnnualPlan ? (
                <p className="-mt-2 mb-3 text-xs text-[var(--wz-mute)]">
                  {getAnnualBillingNote(parseApiPrice(selectedBusinessAnnualPlan.annual_billing) ?? getPlanDisplayPrice(selectedBusinessAnnualPlan))}
                </p>
              ) : null}
              <p className="text-[var(--wz-mute)] text-sm leading-relaxed mb-3 md:mb-6 min-h-[3rem]">
                {selectedBusinessPlanContent?.shortDescription?.trim() || ""}
              </p>

              <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row gap-3 w-full">
                <button
                  type="button"
                  onClick={() => openRegistrationModal("business", 2, "Business Plan")}
                  className="flex-1 whitespace-nowrap py-2.5 md:py-3.5 px-4 rounded-full border border-[var(--wz-line)] hover:border-[var(--wz-line)] bg-[var(--wz-soft)] hover:bg-[var(--wz-tint)] text-[var(--wz-navy)] font-semibold text-sm transition-all text-center"
                ><T k="pricing.11d1f91a" d={"Free Trial"} /></button>
                <button
                  type="button"
                  onClick={() => handlePurchaseBusinessPlan()}
                  disabled={isStartingCheckout}
                  data-plan-code={selectedBusinessPlanCode}
                  className="flex-1 whitespace-nowrap py-2.5 md:py-3.5 px-4 rounded-full text-white font-semibold text-sm hover:opacity-90 transition-opacity shadow-[0_0_20px_rgba(43,87,196,0.3)] text-center disabled:cursor-not-allowed disabled:opacity-70 bg-[var(--wz-blue)]"
                >
                  {isStartingCheckout ? <T k="pricing.a7e1d420" d={"Redirecting..."} /> : <T k="pricing.da1b4d05" d={"Purchase Plan"} />}
                </button>
              </div>
              {businessHighlightedFeatures.length > 0 || businessPlanFeatures.length > 0 ? (
                <>
                  <div className="w-full h-px bg-[var(--wz-tint)] my-3"></div>
                  {businessHighlightedFeatures.map((item, i) => (
                    <p key={`${item}-${i}`} className="text-[var(--wz-blue2)] mb-1 flex text-sm md:text-base gap-2">
                      <span className="flex-shrink-0">
                        <Zap size={16} />
                      </span>
                      {item}
                    </p>
                  ))}
                  {businessPlanFeatures.length > 0 ? (
                    <>
                      <div className="w-full h-px bg-[var(--wz-tint)] my-3"></div>
                      <p className="text-xs font-bold text-[var(--wz-mute)] capitalize tracking-wider mb-4"><T k="pricing.fc338f87" d={"Features"} /></p>
                      <FeatureList items={businessPlanFeatures} />
                    </>
                  ) : null}
                </>
              ) : null}
            </div>
            ) : null}

            {/* Enterprise Plan - only show if enterprise plan is visible in CMS */}
            {enterprisePlanRow ? (
            <div
              key={`${billingPeriod}-enterprise`}
              style={getPlanCardAnimationStyle()}
              className="w-full md:w-[calc(50%-12px)] lg:w-[calc(33.333%-16px)] max-w-sm backdrop-blur-lg border border-[var(--wz-line)] rounded-2xl md:rounded-3xl p-6 md:p-8 flex flex-col shadow-[0_14px_36px_rgba(14,30,69,0.10)] hover:-translate-y-1 transition-transform duration-300 bg-white"
            >
              <div className="mb-1 md:mb-2">
                <h3 className="text-xl md:text-2xl font-bold text-[var(--wz-navy)]"><T k="pricing.282053da" d={"WiiZ For Enterprise"} /></h3>
              </div>
              <div className="mb-2 md:mb-4 flex items-baseline gap-2">
                {isLoadingPricing ? (
                  <div className="flex items-end gap-2">
                    <SkeletonBlock className="h-10 w-32 md:h-12 md:w-40" />
                    <SkeletonBlock className="h-4 w-12" />
                  </div>
                ) : (
                  <span className="text-3xl md:text-4xl font-bold text-[var(--wz-navy)]"><T k="pricing.081ae3fd" d={"Custom"} /></span>
                )}
              </div>
              <p className="text-[var(--wz-mute)] text-sm leading-relaxed mb-3 md:mb-6 min-h-[3rem]">
                {enterprisePlanContent?.shortDescription?.trim() || ""}
              </p>
              <Link
                href="/contact"
                className="w-full sm:w-fit md:w-full py-2.5 md:py-3.5 px-4 md:px-6 rounded-full text-white font-semibold text-sm hover:opacity-90 transition-opacity shadow-[0_0_20px_rgba(43,87,196,0.3)] text-center bg-[var(--wz-blue)]"
              ><T k="pricing.7a0a9bd1" d={"Contact Sales"} /></Link>

              {enterpriseHighlightedFeatures.length > 0 || enterprisePlanFeatures.length > 0 ? (
                <>
                  <div className="w-full h-px bg-[var(--wz-tint)] my-3"></div>
                  {enterpriseHighlightedFeatures.map((item, i) => (
                    <p key={`${item}-${i}`} className="text-[var(--wz-blue2)] mb-1 flex text-sm md:text-base gap-2">
                      <span className="flex-shrink-0">
                        <Zap size={16} />
                      </span>
                      {item}
                    </p>
                  ))}
                  {enterprisePlanFeatures.length > 0 ? (
                    <>
                      <div className="w-full h-px bg-[var(--wz-tint)] my-3"></div>
                      <p className="text-xs font-bold text-[var(--wz-mute)] capitalize tracking-wider mb-4"><T k="pricing.fc338f87" d={"Features"} /></p>
                      <FeatureList items={enterprisePlanFeatures} />
                    </>
                  ) : null}
                </>
              ) : null}
            </div>
            ) : null}
          </div>
        </div>
      </section>

      {/*
      <section className="py-10 md:py-12 bg-white relative font-sans overflow-hidden">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center mb-8 md:mb-12">
            <h2 className="text-2xl md:text-4xl font-bold text-[var(--wz-navy)] mb-2 md:mb-4 tracking-tight" data-aos="fade-down"
              data-aos-duration="1000" data-aos-delay="100">
              Need More Power?
            </h2>
            <p className="text-[var(--wz-mute)] text-sm md:text-base" data-aos="fade-down"
            >
              Top up your account with one-time run packs anytime.
            </p>
          </div>

          <div
            className="flex flex-wrap justify-center gap-6 container mx-auto"
            data-aos="fade-up"
            data-aos-duration="800"
          >
            {isLoadingPricing
              ? Array.from({ length: 3 }).map((_, index) => (
                <div
                  key={`addon-skeleton-${index}`}
                  className="w-full md:w-[calc(50%-12px)] xl:w-[calc(25%-18px)] border border-[var(--wz-line)] rounded-2xl md:rounded-3xl p-4 md:p-6 lg:p-8 flex flex-col shadow-[0_14px_36px_rgba(14,30,69,0.10)] bg-white"
                >
                  <SkeletonBlock className="h-7 w-3/4" />
                  <div className="mt-3">
                    <SkeletonBlock className="h-4 w-28" />
                  </div>
                  <div className="w-full h-px bg-[var(--wz-soft)] my-6"></div>
                  <SkeletonBlock className="h-10 w-28" />
                  <div className="mt-8">
                    <SkeletonBlock className="h-11 w-full" />
                  </div>
                </div>
              ))
              : [
                ...addonPlans.map((addon) => {
                  const addonPrice = getPlanDisplayPrice(addon);
                  const addonComparePrice = getPlanComparePrice(addon);

                  return (
                    <div
                      key={addon.addon_code ?? addon.plan_code ?? addon.name}
                      className="w-full md:w-[calc(50%-12px)] xl:w-[calc(25%-18px)] border border-[var(--wz-line)] rounded-2xl md:rounded-3xl p-4 md:p-6 lg:p-8 flex flex-col shadow-[0_14px_36px_rgba(14,30,69,0.10)] transition-transform hover:-translate-y-1 duration-300 bg-white"
                    >
                      <h3 className="text-xl font-bold text-[var(--wz-navy)] leading-snug mb-1 md:mb-2">
                        {addon.name}
                      </h3>
                      <p className="text-[var(--wz-mute)] text-xs mb-3 md:mb-6">
                        One-time purchase
                      </p>
                      <div className="w-full h-px bg-[var(--wz-soft)] mb-3 md:mb-6"></div>
                      <div className="mb-4 md:mb-8 flex items-baseline gap-2">
                        <span className="text-3xl md:text-4xl font-bold text-[var(--wz-navy)]">
                          {displayPrice(addonPrice)}
                        </span>
                        {addonComparePrice !== null ? (
                          <span className="text-[var(--wz-mute)] text-sm line-through decoration-gray-400">
                            {displayPrice(addonComparePrice)}
                          </span>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const addonCode = addon.addon_code ?? addon.plan_code ?? "";
                          if (!addonCode) {
                            return;
                          }
                          handlePurchaseAddon(addonCode);
                        }}
                        disabled={isStartingCheckout}
                        className="md:w-full sm:w-fit w-full px-8 py-2.5 md:py-3 rounded-full text-white font-medium text-sm hover:opacity-90 transition-opacity mt-auto shadow-[0_0_20px_rgba(43,87,196,0.2)] text-center disabled:cursor-not-allowed disabled:opacity-70 bg-[var(--wz-blue)]"
                      >
                        {isStartingCheckout ? "Redirecting..." : "Buy Pack"}
                      </button>
                    </div>
                  );
                }),
                <div
                  key="custom-addon-pack"
                  className="w-full md:w-[calc(50%-12px)] xl:w-[calc(25%-18px)] border border-[var(--wz-line)] rounded-2xl md:rounded-3xl p-4 md:p-6 lg:p-8 flex flex-col shadow-[0_14px_36px_rgba(14,30,69,0.10)] transition-transform hover:-translate-y-1 duration-300 bg-white"
                >
                  <h3 className="text-xl font-bold text-[var(--wz-navy)] leading-snug mb-1 md:mb-2">
                    WiiZ Custom AddOn Pack
                  </h3>
                  <p className="text-[var(--wz-mute)] text-xs mb-3 md:mb-6">
                    One-time purchase
                  </p>
                  <div className="w-full h-px bg-[var(--wz-soft)] mb-3 md:mb-6"></div>
                  <div className="mb-4 md:mb-8 flex items-baseline gap-2">
                    <span className="text-3xl md:text-4xl font-bold text-[var(--wz-navy)]">
                      Custom
                    </span>
                  </div>
                  <Link
                    href="/contact"
                    className="md:w-full sm:w-fit w-full px-8 py-2.5 md:py-3 rounded-full text-white font-medium text-sm hover:opacity-90 transition-opacity mt-auto shadow-[0_0_20px_rgba(43,87,196,0.2)] text-center bg-[var(--wz-blue)]"
                  >
                    Contact Sales
                  </Link>
                </div>,
              ]}
          </div>

          {!isLoadingPricing && !pricingError && addonPlans.length === 0 ? (
            <p className="mt-6 text-center text-sm text-[var(--wz-mute)]">
              No add-on packs are available right now.
            </p>
          ) : null}
        </div>
      </section>
      */}

      <section className="relative bg-white py-10 md:py-12 xl:py-16  font-sans  px-4 overflow-hidden" >
        <div className="container mx-auto px-0 sm:px-6 lg:px-8 relative z-10">
          <div className="w-full rounded-[1.5rem] md:rounded-[2.5rem] p-6 md:p-8 lg:p-16 flex flex-col md:flex-row items-center justify-between border border-[var(--wz-line)] shadow-2xl overflow-hidden bg-white" data-aos="fade-down" data-aos-duration="700">
            <div className="text-center md:text-left w-full md:max-w-2xl mb-6 md:mb-0 pr-0 md:pr-10">
              <h2 className="text-3xl md:text-4xl font-bold mb-2 tracking-tight leading-tight">
                <span className="text-[var(--wz-navy)]"><T k="pricing.304cdd99" d={"Start Building Enterprise"} /></span>
                <br></br>
                <span className="wz-grad-text"><T k="pricing.25905287" d={"AI Agents Today"} /></span>
              </h2>
              <p className="text-base text-[var(--wz-mute)] md:leading-relaxed max-w-xl"><T k="pricing.9db46559" d={"Join teams using WiiZ to design, deploy, and scale enterprise AI systems with confidence."} /></p>
            </div>

            <div className="flex-shrink-0 md:ml-auto">
              <Link
                href="/register"
                className="inline-flex items-center justify-center text-white px-8  py-2.5 md:py-4 rounded-full text-base font-semibold transition-all hover:scale-105 hover:shadow-2xl hover:shadow-[var(--wz-blue)]/60 duration-300 shadow-xl shadow-[var(--wz-blue)]/50 bg-[var(--wz-blue)]"
              ><T k="pricing.bd2cb051" d={"Get Started"} /></Link>
            </div>
          </div>
        </div>
      </section>
 

      <style jsx>{`
        @keyframes pricingCardReveal {
          0% {
            opacity: 0;
            transform: translateY(28px) scale(0.96);
            filter: blur(8px);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
            filter: blur(0);
          }
        }
      `}</style>

      {loginModalOpen ? (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 px-4 py-6"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pricing-login-modal-title"
            className="relative w-full max-w-lg overflow-hidden rounded-[1.5rem] border border-[var(--wz-line)] bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--wz-line)] px-5 py-4 md:px-6">
              <div>
                <p className="text-xs capitalize tracking-[0.08em] text-[var(--wz-blue2)]">
                  {pendingRegistrationType === "business" ? <T k="pricing.fc870a13" d={"WiiZ for Business"} /> : <T k="pricing.b26bc867" d={"WiiZ for Developer"} />}
                </p>
                <h2
                  id="pricing-login-modal-title"
                  className="mt-2 text-xl font-semibold text-[var(--wz-navy)]"
                >
                  {modalView === "login-success"
                    ? <T k="pricing.1d38162c" d={"Login Successful!"} />
                    : modalView === "reset"
                      ? <T k="pricing.3fb75e3b" d={"Reset Password"} />
                      : <T k="pricing.cfbcb6f4" d={"Login to purchase plans"} hl />}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeLoginModal}
                aria-label={tx("pricing.0d191b86", "Close login modal")}
                className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--wz-mute)] transition-colors hover:bg-[var(--wz-tint)] hover:text-[var(--wz-blue)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="px-5 py-5 md:px-6 md:py-6">
              {modalView === "login-success" ? (
                <div className="space-y-6">
                  <p className="text-sm leading-7 text-[var(--wz-mute)]"><T k="pricing.5d327d3a" d={"Now please select the plan you want to purchase."} /></p>
                  {/* <div className="flex flex-col gap-3">
                    <a
                      href={HUB_LOGIN_URL}
                      className="inline-flex w-full items-center justify-center rounded-full px-5 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 bg-[var(--wz-blue)]"
                    >
                      Go to Hub at WiiZ Atlas 2.0
                    </a>
                  </div> */}
                </div>
              ) : modalView === "reset" ? (
                <form className="space-y-4" onSubmit={handleResetPassword}>
                  <p className="text-sm leading-7 text-[var(--wz-mute)]"><T k="pricing.85d18d77" d={"Enter your email and we'll send you a reset link."} /></p>

                  <div>
                    <label className="mb-2 block text-sm text-[var(--wz-mute)]"><T k="pricing.09ba557f" d={"Email Address"} />{" "}<span className="text-[var(--wz-navy)]">*</span>
                    </label>
                    <input
                      type="email"
                      value={resetEmail}
                      onChange={(event) => setResetEmail(event.target.value)}
                      className="w-full rounded-xl border border-[var(--wz-line)] bg-[var(--wz-soft)] px-4 py-3 text-sm text-[var(--wz-navy)] placeholder:text-gray-500 focus:border-[var(--wz-blue2)] focus:outline-none"
                    />
                  </div>

                  {resetError ? (
                    <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
                      {resetError}
                    </div>
                  ) : null}

                  {resetSuccessMessage ? (
                    <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                      {resetSuccessMessage}
                    </div>
                  ) : null}

                  <div className="flex flex-col gap-3">
                    <button
                      type="submit"
                      disabled={isSendingResetLink}
                      className="inline-flex w-full items-center justify-center rounded-full px-5 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-70 bg-[var(--wz-blue)]"
                    >
                      {isSendingResetLink ? <T k="pricing.c338c191" d={"Sending..."} /> : <T k="pricing.b8ec5543" d={"Send reset link"} />}
                    </button>
                    <button
                      type="button"
                      onClick={switchToLoginView}
                      className="inline-flex w-full items-center justify-center rounded-full border border-[var(--wz-line)] px-5 py-3 text-sm font-semibold text-[var(--wz-mute)] transition-colors hover:bg-[var(--wz-tint)] hover:text-[var(--wz-blue)]"
                    ><T k="pricing.b5cd3215" d={"Back to Login"} /></button>
                  </div>
                </form>
              ) : (
                <form className="space-y-4" onSubmit={handleLoginSubmit}>
                  <div>
                    <label className="mb-2 block text-sm text-[var(--wz-mute)]"><T k="pricing.84c29015" d={"Username"} />{" "}<span className="text-[var(--wz-navy)]">*</span>
                    </label>
                    <input
                      type="text"
                      value={loginForm.username}
                      onChange={handleLoginChange("username")}
                      className="w-full rounded-xl border border-[var(--wz-line)] bg-[var(--wz-soft)] px-4 py-3 text-sm text-[var(--wz-navy)] placeholder:text-gray-500 focus:border-[var(--wz-blue2)] focus:outline-none"
                    />
                  </div>

                  <label className="mb-2 block text-sm text-[var(--wz-mute)]"><T k="pricing.8be3c943" d={"Password"} />{" "}<span className="text-[var(--wz-navy)]">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={loginForm.password}
                      onChange={handleLoginChange("password")}
                      className="w-full rounded-xl border border-[var(--wz-line)] bg-[var(--wz-soft)] px-4 py-3 text-sm text-[var(--wz-navy)] placeholder:text-gray-500 focus:border-[var(--wz-blue2)] focus:outline-none pr-12"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((previous) => !previous)}
                      className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-black hover:text-gray-800 transition-colors"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      title={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm text-[var(--wz-mute)]"><T k="pricing.f098a2b9" d={"Verify you are human"} />{" "}<span className="text-[var(--wz-navy)]">*</span>
                    </label>
                    <div className="w-full overflow-hidden">
                      <div
                        ref={recaptchaContainerRef}
                        className="min-h-[72px] sm:min-h-[78px] inline-flex origin-left scale-[0.92] sm:scale-100 rounded-md overflow-hidden"
                      />
                    </div>
                  </div>

                  {loginError ? (
                    <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
                      {loginError}
                    </div>
                  ) : null}

                  <button
                    type="submit"
                    disabled={isLoggingIn || isStartingCheckout}
                    className="inline-flex w-full items-center justify-center rounded-full px-5 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-70 bg-[var(--wz-blue)]"
                  >
                    {isLoggingIn
                      ? <T k="pricing.2b01abd3" d={"Logging in..."} />
                      : isStartingCheckout
                        ? <T k="pricing.a7e1d420" d={"Redirecting..."} />
                        : <T k="pricing.4e5a2893" d={"Login"} />}
                  </button>

                  <div className="space-y-2 pt-1 text-sm text-[var(--wz-mute)]">
                    <p><T k="pricing.f838dc11" d={"Don't have an account?"} />{" "}
                      <Link
                        href={`/register?user_type=${pendingRegistrationType}`}
                        className="font-semibold text-[var(--wz-blue2)] hover:text-[var(--wz-blue)]"
                      ><T k="pricing.19e93057" d={"Create a new account"} /></Link>
                    </p>
                    <p>
                      <button
                        type="button"
                        onClick={switchToResetView}
                        className="font-semibold text-[var(--wz-blue2)] hover:text-[var(--wz-blue)]"
                      ><T k="pricing.4c29f7f0" d={"Forgot password?"} /></button>
                    </p>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      ) : null}
      {registrationModal.isOpen ? (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 backdrop-blur-sm px-6 sm:px-8 py-6 md:py-10 overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="registration-modal-title"
            className="relative w-full max-w-2xl lg:max-w-3xl overflow-hidden rounded-[1.5rem] md:rounded-[2rem] border border-[var(--wz-line)] px-6 py-7 sm:px-10 sm:py-9 md:px-12 md:py-10 shadow-2xl my-auto max-h-[92vh] overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden bg-[var(--wz-soft)]"
          >
            <button
              type="button"
              onClick={closeRegistrationModal}
              className="absolute top-5 right-5 z-10 p-2 rounded-full bg-[var(--wz-soft)] hover:bg-[var(--wz-tint)] text-[var(--wz-mute)] hover:text-[var(--wz-blue)] transition-colors"
              aria-label={tx("pricing.70d3a544", "Close modal")}
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex justify-center mb-4">
              <img src="/api/assets/logos/primary-white-logo.png" alt={tx("pricing.50045aaa", "WiiZ Logo")} className="h-12 sm:h-14 w-auto" />
            </div>

            <div className="text-center mb-6">
              <h2 id="registration-modal-title" className="text-2xl md:text-3xl font-bold text-[var(--wz-navy)] mb-1 tracking-tight">
                {registrationModal.userType === "business"
                  ? <T k="pricing.124c4d0e" d={"Create a Business Account"} />
                  : <T k="pricing.b2feb7f4" d={"Create a Developer Account"} hl />}
              </h2>
            </div>

            {registrationModal.userType === "developer" ? (
              <DeveloperRegistrationForm
                planId={registrationModal.planId}
                planName={registrationModal.planName}
                onClose={closeRegistrationModal}
                showPlanBadge={true}
              />
            ) : (
              <BusinessRegistrationForm
                planId={registrationModal.planId}
                planName={registrationModal.planName}
                onClose={closeRegistrationModal}
                showPlanBadge={true}
              />
            )}
          </div>
        </div>
      ) : null}
    </main>
  );
}
