"use client";

import { recordAcceptance } from "@/src/lib/record-acceptance";
import { T, useSiteText } from "@/src/components/website/site-text";
import PolicyModalTrigger from "@/src/components/website/policy-modal-trigger";
import SocialAuthButtons from "@/src/components/website/social-auth-buttons";
import { RECAPTCHA_SITE_KEY, BUSINESS_FREE_PLAN_CODE } from "@/src/config/public-env";
import { BUSINESS_LOGIN_URL } from "@/src/features/auth/website-auth";
import { usePlanCodes } from "@/src/hooks/use-plan-codes";
import { generateBusinessOtp, verifyBusinessOtp, submitBusinessSignup, checkUserExists } from "@/src/services/auth.service";
import { CheckCircle2, Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useEffect, useRef, useState } from "react";

export type BusinessFormData = {
  first_name: string;
  last_name: string;
  official_email: string;
  contact_number: string;
  organisation_name: string;
  preferred_system_username: string;
  organisation_address: string;
  tax_id: string;
  password: string;
  confirm_password: string;
};

export type BusinessRegistrationFormProps = {
  planId?: number;
  planName?: string;
  onSuccess?: () => void;
  onClose?: () => void;
  showPlanBadge?: boolean;
  initialEmail?: string;
  onStepChange?: (step: RegisterStep) => void;
};

type RegisterStep = "email" | "otp" | "details" | "success";

const initialBusinessForm: BusinessFormData = {
  first_name: "",
  last_name: "",
  official_email: "",
  contact_number: "",
  organisation_name: "",
  preferred_system_username: "",
  organisation_address: "",
  tax_id: "",
  password: "",
  confirm_password: "",
};

const OTP_RESEND_COOLDOWN_SECONDS = 60;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phonePattern = /^[+\d][\d\s().-]{6,}$/;

function getErrorMessage(error: unknown) {
  if (error instanceof Error) {
    return error.message;
  }
  return "Something went wrong. Please try again.";
}

function mapApiErrorField(message: string): string | null {
  const lower = message.toLowerCase();
  if (/otp|verification code/.test(lower)) return "otp";
  if (/email/.test(lower)) return "official_email";
  if (/username/.test(lower)) return "preferred_system_username";
  if (/password/.test(lower)) return "password";
  if (/recaptcha|captcha|human/.test(lower)) return "captcha";
  if (/tax/.test(lower)) return "tax_id";
  if (/phone|contact/.test(lower)) return "contact_number";
  if (/org/.test(lower)) return "organisation_name";
  if (/first name/.test(lower)) return "first_name";
  if (/last name/.test(lower)) return "last_name";
  return null;
}

// Backend 409 responses use API payload keys (e.g. "username", "email"),
// while the form keeps errors under its own field keys.
function mapApiFieldNameToFormField(field: string): string | null {
  const apiFieldToFormField: Record<string, string> = {
    username: "preferred_system_username",
    preferred_system_username: "preferred_system_username",
    email: "official_email",
    official_email: "official_email",
    org_name: "organisation_name",
    organisation_name: "organisation_name",
    org_address: "organisation_address",
    organisation_address: "organisation_address",
    contact_number: "contact_number",
    contact: "contact_number",
    phone: "contact_number",
    tax_id: "tax_id",
    tax: "tax_id",
    otp: "otp",
    password: "password",
    confirm_password: "confirm_password",
    captcha: "captcha",
    recaptcha: "captcha",
    first_name: "first_name",
    last_name: "last_name",
  };

  return apiFieldToFormField[field.trim().toLowerCase()] ?? null;
}



export default function BusinessRegistrationForm({
  planId = 2,
  planName = "Business Plan",
  onSuccess,
  onClose,
  showPlanBadge = true,
  initialEmail = "",
  onStepChange,
}: BusinessRegistrationFormProps) {
  const tx = useSiteText();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { defaults: planDefaults } = usePlanCodes();
  const [step, setStep] = useState<RegisterStep>("email");
  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState("");
  const [formData, setFormData] = useState<BusinessFormData>({
    ...initialBusinessForm,
    official_email: initialEmail,
  });
  const [hasAcceptedPolicies, setHasAcceptedPolicies] = useState(false);
  const [loading, setLoading] = useState<"otp" | "signup" | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [resendCountdown, setResendCountdown] = useState(0);
  const [recaptchaToken, setRecaptchaToken] = useState("");
  const [recaptchaLoaded, setRecaptchaLoaded] = useState(false);
  const recaptchaContainerRef = useRef<HTMLDivElement | null>(null);
  const recaptchaWidgetIdRef = useRef<number | null>(null);

  const markRecaptchaAsLoaded = () => {
    if (typeof window !== "undefined" && window.grecaptcha && typeof window.grecaptcha.render === "function") {
      setRecaptchaLoaded(true);
    }
  };

  useEffect(() => {
    if (!searchParams) return;
    const oauthError = searchParams.get("oauth_error");
    const oauthStep = searchParams.get("oauth_step");
    const oauthEmail = searchParams.get("oauth_email");
    const oauthFirstName = searchParams.get("oauth_first_name");
    const oauthLastName = searchParams.get("oauth_last_name");
    const oauthUsername = searchParams.get("oauth_username");
    const oauthVerified = searchParams.get("oauth_verified");

    if (oauthError) {
      setErrorMessage(oauthError);
      setSuccessMessage("");
      setStep("email");
      return;
    }

    if (oauthStep === "details" && oauthEmail && oauthVerified === "1") {
      setEmail(oauthEmail);
      setOtp("");
      setErrorMessage("");
      setSuccessMessage("Your email has been verified successfully. Complete the remaining details.");
      setFormData((previous) => ({
        ...previous,
        official_email: oauthEmail,
        first_name: oauthFirstName ?? previous.first_name,
        last_name: oauthLastName ?? previous.last_name,
        preferred_system_username: previous.preferred_system_username || oauthUsername || oauthEmail,
      }));
      setStep("details");
    }
  }, [searchParams]);

  useEffect(() => {
    onStepChange?.(step);
  }, [step, onStepChange]);

  useEffect(() => {
    if (resendCountdown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCountdown((previous) => {
        if (previous <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return previous - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCountdown]);

  useEffect(() => {
    if (step !== "details" || !recaptchaLoaded || !recaptchaContainerRef.current || recaptchaWidgetIdRef.current !== null) {
      return;
    }

    const renderRecaptcha = () => {
      if (!window.grecaptcha || typeof window.grecaptcha.render !== "function" || !recaptchaContainerRef.current) {
        return;
      }

      try {
        recaptchaWidgetIdRef.current = window.grecaptcha.render(recaptchaContainerRef.current, {
          sitekey: RECAPTCHA_SITE_KEY,
          callback: (token: string) => {
            setRecaptchaToken(token);
            setErrorMessage("");
            clearFieldError("captcha");
          },
          "expired-callback": () => {
            setRecaptchaToken("");
          },
          "error-callback": () => {
            setRecaptchaToken("");
            setFieldErrors((previous) => ({ ...previous, captcha: "reCAPTCHA could not be verified. Please try again." }));
          },
        });
      } catch {
        // Handle widget re-render
      }
    };

    if (typeof window.grecaptcha?.ready === "function") {
      window.grecaptcha.ready(renderRecaptcha);
      return;
    }

    renderRecaptcha();
  }, [recaptchaLoaded, step]);

  useEffect(() => {
    const scriptId = "google-recaptcha-script";
    let pollTimer: number | null = null;
    const existingScript = document.getElementById(scriptId) as HTMLScriptElement | null;

    const startPolling = () => {
      if (pollTimer !== null) window.clearInterval(pollTimer);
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
        if (pollTimer !== null) window.clearInterval(pollTimer);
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
      if (pollTimer !== null) window.clearInterval(pollTimer);
    };
  }, []);

  const sendOtp = async () => {
    setErrorMessage("");
    setFieldErrors({});

    if (!email.trim()) {
      setFieldErrors({ email: "Please enter your official email address." });
      return;
    }

    if (!emailPattern.test(email.trim())) {
      setFieldErrors({ email: "Please enter a valid official email address." });
      return;
    }

    setLoading("otp");
    setSuccessMessage("");

    try {
      // Check if user already exists before sending OTP
      const userExists = await checkUserExists(email.trim(), "business");
      if (userExists) {
        setFieldErrors({ email: "This email is already registered. Please log in instead." });
        setLoading(null);
        return;
      }

      const response = await generateBusinessOtp({ email: email.trim() });
      setStep("otp");
      setResendCountdown(OTP_RESEND_COOLDOWN_SECONDS);
      setSuccessMessage(response?.message || "OTP sent successfully. Please check your email.");
    } catch (error) {
      const errStr = getErrorMessage(error);
      if (mapApiErrorField(errStr) === "official_email") {
        setFieldErrors({ email: errStr });
      } else {
        setErrorMessage(errStr);
      }
    } finally {
      setLoading(null);
    }
  };

  const handleEmailSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await sendOtp();
  };

  const handleOtpSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage("");
    setFieldErrors({});

    if (!otp.trim()) {
      setFieldErrors({ otp: "Please enter the OTP." });
      return;
    }

    setLoading("otp");
    setSuccessMessage("");

    try {
      await verifyBusinessOtp({ email: email.trim(), otp: otp.trim() });
      setFormData((previous) => ({
        ...previous,
        official_email: email.trim(),
        preferred_system_username: email.trim(),
      }));
      setStep("details");
    } catch (error) {
      const errStr = getErrorMessage(error);
      setFieldErrors({
        otp: errStr.includes("invalid") || errStr.includes("Invalid") ? "Invalid OTP. Please try again." : errStr,
      });
    } finally {
      setLoading(null);
    }
  };

  const clearFieldError = (field: string) => {
    setFieldErrors((previous) => {
      if (!previous[field]) return previous;
      const next = { ...previous };
      delete next[field];
      return next;
    });
  };

  const updateField = (fieldKey: keyof BusinessFormData, value: string) => {
    setFormData((previous) => ({ ...previous, [fieldKey]: value }));
    setErrorMessage("");
    clearFieldError(fieldKey);
  };

  const handleBusinessSignup = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const isOAuthSignup =
      searchParams?.get("oauth_verified") === "1" && Boolean(searchParams?.get("oauth_provider"));
    const trimmed = Object.fromEntries(
      Object.entries(formData).map(([key, value]) => [key, value.trim()]),
    ) as BusinessFormData;
    const officialEmail = (email || trimmed.official_email).trim();

    // Validation Rules
    const errors: Record<string, string> = {};
    if (!trimmed.first_name) {
      errors.first_name = "First Name is required.";
    }
    if (!trimmed.last_name) {
      errors.last_name = "Last Name is required.";
    }
    if (!officialEmail) {
      errors.official_email = "Official Email ID is required.";
    } else if (!emailPattern.test(officialEmail)) {
      errors.official_email = "Please enter a valid official email address.";
    }
    if (!trimmed.preferred_system_username) {
      errors.preferred_system_username = "Preferred System Username is required.";
    }
    if (!trimmed.contact_number) {
      errors.contact_number = "Contact Number is required.";
    } else if (!phonePattern.test(trimmed.contact_number)) {
      errors.contact_number = "Please enter a valid contact number.";
    }
    if (!trimmed.organisation_name) {
      errors.organisation_name = "Organization Name is required.";
    }
    if (!trimmed.organisation_address) {
      errors.organisation_address = "Organization Address is required.";
    }
    if (!trimmed.password) {
      errors.password = "Password is required.";
    }
    if (!trimmed.confirm_password) {
      errors.confirm_password = "Confirm Password is required.";
    } else if (trimmed.password !== trimmed.confirm_password) {
      errors.confirm_password = "Password and Confirm Password do not match.";
    }
    if (!isOAuthSignup && !otp.trim()) {
      errors.otp = "OTP is required before signup.";
    }
    if (!recaptchaToken) {
      errors.captcha = "Please complete the reCAPTCHA verification.";
    }
    if (!hasAcceptedPolicies) {
      errors.policies = "Please accept the Terms and Conditions and Privacy Policy.";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setErrorMessage(
        errors.otp && step !== "otp" ? errors.otp : "",
      );
      return;
    }

    setLoading("signup");
    setErrorMessage("");
    setFieldErrors({});
    setSuccessMessage("");

    try {
      const response = await submitBusinessSignup({
        username: trimmed.preferred_system_username || officialEmail,
        password: trimmed.password,
        email: officialEmail,
        first_name: trimmed.first_name,
        last_name: trimmed.last_name,
        org_name: trimmed.organisation_name,
        org_address: trimmed.organisation_address,
        tax_id: trimmed.tax_id,
        contact_number: trimmed.contact_number,
        plan: "free_trial",
        otp: otp.trim() ? otp.trim() : undefined,
        login_type: isOAuthSignup ? "social" : undefined,
      });

      recordAcceptance({
        event: "signup", email: officialEmail, name: `${trimmed.first_name} ${trimmed.last_name}`, organisation: trimmed.organisation_name,
        accountType: "business", plan: planName, method: isOAuthSignup ? "social" : "email", ticked: true,
      });

      setStep("success");
      const successMsg = response?.message || "Your business account has been created successfully.";
      setSuccessMessage(successMsg);
      setFormData(initialBusinessForm);
      setHasAcceptedPolicies(false);
      setRecaptchaToken("");
      setErrorMessage("");
      setFieldErrors({});

      const method = isOAuthSignup ? "social" : "email";
      const teamId =
        (response as { team_id?: string | number })?.team_id ??
        ((response as { data?: { team_id?: string | number } })?.data?.team_id ?? null);

      if (teamId !== null) {
        window.trackEvent?.("signup_complete", {
          method,
          account_type: "business",
          plan_id: planId,
          plan_name: planName,
          team_id: String(teamId),
        });
      } else {
        window.onSignupComplete?.(method, "business");
      }

      if (window.grecaptcha && recaptchaWidgetIdRef.current !== null) {
        window.grecaptcha.reset(recaptchaWidgetIdRef.current);
      }

      onSuccess?.();

      setTimeout(() => {
        window.location.href = BUSINESS_LOGIN_URL;
      }, 2000);
    } catch (error) {
      const errStr = getErrorMessage(error);
      const apiError = error as { field?: string; status?: number; detail?: unknown[] };
      const detailArr = apiError.detail;
      const nextFieldErrors: Record<string, string> = {};

      const mappedApiField = apiError.field ? mapApiFieldNameToFormField(apiError.field) : null;
      if (mappedApiField) {
        nextFieldErrors[mappedApiField] = errStr;
      }

      if (Object.keys(nextFieldErrors).length === 0 && Array.isArray(detailArr) && detailArr.length > 0) {
        for (const item of detailArr) {
          if (item && typeof item === "object" && "loc" in item && "msg" in item) {
            const loc = (item as { loc?: unknown[]; msg?: string }).loc;
            const msg = (item as { msg?: string }).msg;
            if (Array.isArray(loc) && loc.length > 0 && msg) {
              const apiKey = String(loc[loc.length - 1]);
              const formKey = mapApiFieldNameToFormField(apiKey) ?? apiKey;
              nextFieldErrors[formKey] = msg;
            }
          }
        }
      }

      if (Object.keys(nextFieldErrors).length === 0) {
        const field = mapApiErrorField(errStr);
        if (field) {
          nextFieldErrors[field] = errStr;
        }
      }

      if (Object.keys(nextFieldErrors).length > 0) {
        setFieldErrors(nextFieldErrors);
      }

      // Only fall back to the top-level banner when no field could be highlighted.
      if (Object.keys(nextFieldErrors).length === 0 || (nextFieldErrors.otp && step !== "otp")) {
        setErrorMessage(errStr);
      }
      setRecaptchaToken("");
      if (window.grecaptcha && recaptchaWidgetIdRef.current !== null) {
        window.grecaptcha.reset(recaptchaWidgetIdRef.current);
      }
    } finally {
      setLoading(null);
    }
  };

  const inputClassName =
    "w-full bg-[#FFFFFF05] border border-[var(--wz-line)] rounded-xl px-3.5 py-2.5 text-[var(--wz-navy)] placeholder:text-[var(--wz-mute)] text-base sm:text-sm focus:outline-none focus:border-[var(--wz-blue2)] transition-colors";
  const otpHintClassName =
    "w-full bg-[#FFFFFF05] border border-[var(--wz-line)] rounded-xl px-4 py-2.5 text-[var(--wz-navy)] placeholder:text-gray-500 text-center text-xl sm:text-2xl tracking-[0.08em] font-mono focus:outline-none focus:border-[var(--wz-blue2)] transition-colors";
  const resendLabel =
    resendCountdown > 0
      ? `Resend in ${String(Math.floor(resendCountdown / 60)).padStart(2, "0")}:${String(
          resendCountdown % 60,
        ).padStart(2, "0")}`
      : "Resend";

  const renderField = (
    name: keyof BusinessFormData,
    label: string,
    required = true,
  ) => {
    const isPasswordField = name === "password" || name === "confirm_password";
    const isPasswordVisible = name === "password" ? showPassword : showConfirmPassword;
    const togglePasswordVisibility = () => {
      if (name === "password") {
        setShowPassword((previous) => !previous);
      } else {
        setShowConfirmPassword((previous) => !previous);
      }
    };
    const isReadOnlyEmail = name === "official_email" && Boolean(email);

    return (
      <div>
        <label className="block text-xs sm:text-sm font-medium text-[var(--wz-mute)] mb-1.5">
          {label} {required ? <span className="text-[var(--wz-navy)]">*</span> : null}
        </label>
        <div className="relative">
          <input
            type={isPasswordField ? (isPasswordVisible ? "text" : "password") : name === "official_email" ? "email" : "text"}
            name={name}
            value={name === "official_email" ? email || formData[name] : formData[name]}
            onChange={(event) => updateField(name, event.target.value)}
            placeholder={label}
            readOnly={isReadOnlyEmail}
            aria-readonly={isReadOnlyEmail}
            className={`${inputClassName} ${isPasswordField ? "pr-12" : ""} ${isReadOnlyEmail ? "opacity-80 cursor-not-allowed" : ""}`}
          />
          {isPasswordField ? (
            <button
              type="button"
              onClick={togglePasswordVisibility}
              className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-[var(--wz-mute)] transition-colors hover:text-[var(--wz-mute)]"
              aria-label={isPasswordVisible ? `Hide ${label}` : `Show ${label}`}
              title={isPasswordVisible ? "Hide password" : "Show password"}
            >
              {isPasswordVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          ) : null}
        </div>
        {fieldErrors[name] ? (
          <p className="mt-1.5 text-xs text-red-700">{fieldErrors[name]}</p>
        ) : null}
      </div>
    );
  };

  return (
    <div className="w-full">
      {showPlanBadge && (
        <div className="mb-4 flex items-center justify-center">
          <span className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-[var(--wz-blue)]/30 border border-[var(--wz-blue-light)]/40 text-[var(--wz-blue2)] text-xs sm:text-sm font-semibold tracking-wide"><T k="register-business.913daae7" d={"Selected Plan:"} />{" "}{planName}
          </span>
        </div>
      )}

      {errorMessage ? (
        <div className="mb-4 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorMessage}
        </div>
      ) : null}

      {successMessage && step !== "success" ? (
        <div className="mb-4 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {successMessage}
        </div>
      ) : null}

      {step === "email" ? (
        <form className="space-y-4 sm:space-y-5 py-2" onSubmit={handleEmailSubmit}>
          <div>
            <label className="block text-xs sm:text-sm font-medium text-[var(--wz-mute)] mb-1.5"><T k="register-business.c58d5aa8" d={"Verify your Official Email ID"} />{" "}<span className="text-[var(--wz-navy)]">*</span>
            </label>
            <input
              type="email"
              name="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                clearFieldError("email");
              }}
              placeholder={tx("register-business.c58d5aa8", "Verify your Official Email ID")}
              className={inputClassName}
            />
            {fieldErrors.email ? (
              <p className="mt-1.5 text-xs text-red-700">{fieldErrors.email}</p>
            ) : null}
          </div>

          <button
            type="submit"
            disabled={loading === "otp" || !email.trim()}
            className="w-full bg-[var(--wz-blue)] disabled:opacity-70 disabled:cursor-not-allowed hover:scale-[1.02] text-white py-3 rounded-xl text-sm sm:text-base font-semibold transition-all shadow-lg mt-2"
          >
            {loading === "otp" ? <T k="register-business.adf8e8ba" d={"Sending OTP..."} /> : <T k="register-business.6de63473" d={"Send OTP"} />}
          </button>

          <SocialAuthButtons intent="signup" userType="business" variant="icons" />

          <p className="text-center text-sm text-[var(--wz-mute)] pt-1"><T k="register-business.8559034a" d={"Already have an account?"} />{" "}
            <a href={BUSINESS_LOGIN_URL} className="text-[var(--wz-blue2)] hover:underline font-medium"><T k="register-business.f7c400ed" d={"Log in"} /></a>
          </p>

          <p className="text-center text-xs text-gray-500"><T k="register-business.fda4fac5" d={"By continuing, you agree to our"} />{" "}
            <PolicyModalTrigger policy="terms" className="text-[var(--wz-mute)] underline hover:text-[var(--wz-blue)]"><T k="register-business.894031ed" d={"Terms and Conditions"} /></PolicyModalTrigger>{" "}<T k="register-business.cffa50a3" d={"and"} />{" "}
            <PolicyModalTrigger policy="privacy" className="text-[var(--wz-mute)] underline hover:text-[var(--wz-blue)]"><T k="register-business.9db108ba" d={"Privacy Policy"} /></PolicyModalTrigger>{" "}
            <span className="text-[var(--wz-navy)]">*</span>
          </p>
        </form>
      ) : null}

      {step === "otp" ? (
        <form className="space-y-4 sm:space-y-5 py-2" onSubmit={handleOtpSubmit}>
          <div>
            <label className="block text-xs sm:text-sm font-medium text-[var(--wz-mute)] mb-1.5"><T k="register-business.c58d5aa8" d={"Verify your Official Email ID"} />{" "}<span className="text-[var(--wz-navy)]">*</span>
            </label>
            <input type="email" value={email} readOnly className={`${inputClassName} opacity-70`} />
          </div>

          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="block text-xs sm:text-sm font-medium text-[var(--wz-mute)]"><T k="register-business.50cdc18b" d={"Verification Code"} />{" "}<span className="text-[var(--wz-navy)]">*</span>
              </label>
              <button
                type="button"
                onClick={sendOtp}
                disabled={loading === "otp" || resendCountdown > 0}
                className="text-xs text-[var(--wz-blue2)] hover:underline disabled:no-underline disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading === "otp" ? <T k="register-business.c338c191" d={"Sending..."} /> : resendLabel}
              </button>
            </div>
            <input
              type="text"
              name="otp"
              maxLength={6}
              value={otp}
              onChange={(event) => {
                setOtp(event.target.value.replace(/\D/g, ""));
                clearFieldError("otp");
              }}
              placeholder={tx("register-business.50cdc18b", "Verification Code")}
              className={otpHintClassName}
            />
            {fieldErrors.otp ? (
              <p className="mt-1.5 text-xs text-red-700">{fieldErrors.otp}</p>
            ) : null}
          </div>

          <button
            type="submit"
            className="w-full bg-[var(--wz-blue)] hover:scale-[1.02] text-white py-3 rounded-xl text-sm sm:text-base font-semibold transition-all shadow-lg mt-2"
          ><T k="register-business.603a2ee7" d={"Verify OTP"} /></button>
        </form>
      ) : null}

      {step === "details" ? (
        <form className="space-y-4 py-2" onSubmit={handleBusinessSignup}>
          {/* Personal Information */}
          <div className="flex items-center gap-3 my-1">
            <span className="text-xs sm:text-sm font-semibold text-[var(--wz-mute)] tracking-wide capitalize"><T k="register-business.ad12e422" d={"Personal Information"} /></span>
            <div className="flex-1 h-px bg-[var(--wz-tint)]" />
          </div>

          <div className="grid gap-3 sm:gap-4 md:grid-cols-2">
            {renderField("first_name", "First Name")}
            {renderField("last_name", "Last Name")}
            <div className="md:col-span-2">
              {renderField("preferred_system_username", "Preferred System Username")}
            </div>
          </div>

          {/* Contact & Organization Information */}
          <div className="flex items-center gap-3 my-1 pt-1">
            <span className="text-xs sm:text-sm font-semibold text-[var(--wz-mute)] tracking-wide capitalize"><T k="register-business.3f18b552" d={"Contact & Organization Information"} /></span>
            <div className="flex-1 h-px bg-[var(--wz-tint)]" />
          </div>

          <div className="grid gap-3 sm:gap-4 md:grid-cols-2">
            {renderField("official_email", "Official Email ID")}
            {renderField("contact_number", "Contact Number")}
            {renderField("organisation_name", "Organization Name")}
            <div className="md:col-span-2">
              {renderField("organisation_address", "Organization Address")}
            </div>
          </div>

          {/* Security & Identification */}
          <div className="flex items-center gap-3 my-1 pt-1">
            <span className="text-xs sm:text-sm font-semibold text-[var(--wz-mute)] tracking-wide capitalize"><T k="register-business.73d18895" d={"Security & Identification"} /></span>
            <div className="flex-1 h-px bg-[var(--wz-tint)]" />
          </div>

          <div className="grid gap-3 sm:gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              {renderField("tax_id", "Tax ID", false)}
            </div>
            {renderField("password", "Password")}
            {renderField("confirm_password", "Confirm Password")}
          </div>

          <div>
            <label className="block text-xs sm:text-sm font-medium text-[var(--wz-mute)] mb-1.5"><T k="register-business.f098a2b9" d={"Verify you are human"} />{" "}<span className="text-[var(--wz-navy)]">*</span>
            </label>
            <div className="flex min-h-[72px] w-full items-center justify-start overflow-hidden sm:justify-center md:justify-start">
              <div
                ref={recaptchaContainerRef}
                className="inline-flex max-w-full origin-left scale-[0.92] sm:scale-100 rounded-md overflow-hidden"
              />
            </div>
            {fieldErrors.captcha ? (
              <p className="mt-1.5 text-xs text-red-700">{fieldErrors.captcha}</p>
            ) : null}
          </div>

          <label className="flex items-start gap-3 rounded-xl border border-[var(--wz-line)] bg-[var(--wz-soft)] px-3.5 py-2.5 text-xs sm:text-sm text-[var(--wz-mute)]">
            <input
              type="checkbox"
              checked={hasAcceptedPolicies}
              onChange={(event) => {
                setHasAcceptedPolicies(event.target.checked);
                clearFieldError("policies");
              }}
              className="mt-0.5 h-4 w-4 rounded border-[var(--wz-line)] bg-transparent accent-[var(--wz-blue-light)]"
            />
            <span><T k="register-business.fdd995f7" d={"I agree to the"} />{" "}
              <PolicyModalTrigger policy="terms" className="text-[var(--wz-mute)] underline transition-colors hover:text-[var(--wz-blue)]"><T k="register-business.894031ed" d={"Terms and Conditions"} /></PolicyModalTrigger>{" "}<T k="register-business.cffa50a3" d={"and"} />{" "}
              <PolicyModalTrigger policy="privacy" className="text-[var(--wz-mute)] underline transition-colors hover:text-[var(--wz-blue)]"><T k="register-business.9db108ba" d={"Privacy Policy"} /></PolicyModalTrigger>{" "}
              <span className="text-[var(--wz-navy)]">*</span>
            </span>
          </label>
          {fieldErrors.policies ? (
            <p className="-mt-2 text-xs text-red-700">{fieldErrors.policies}</p>
          ) : null}

          <button
            type="submit"
            disabled={loading === "signup"}
            className="w-full bg-[var(--wz-blue)] disabled:opacity-70 disabled:cursor-not-allowed hover:scale-[1.02] text-white py-3 rounded-xl text-sm sm:text-base font-semibold transition-all shadow-lg mt-2"
          >
            {loading === "signup" ? <T k="register-business.2b6226c6" d={"Creating Account..."} /> : <T k="register-business.2fc6dcd0" d={"Create Business Account"} />}
          </button>
        </form>
      ) : null}

      {step === "success" ? (
        <div className="text-center py-6 space-y-4">
          <CheckCircle2 className="w-14 h-14 text-emerald-700 mx-auto animate-bounce" />
          <h3 className="text-xl font-bold text-[var(--wz-navy)]"><T k="register-business.c6a36580" d={"Business Account Created!"} /></h3>
          <p className="text-sm text-emerald-700">{successMessage}</p>
          <div className="pt-3 flex flex-col sm:flex-row gap-3 justify-center">
            <a
              href={BUSINESS_LOGIN_URL}
              className="px-6 py-2.5 rounded-xl bg-[var(--wz-blue)] text-white font-semibold text-sm hover:opacity-90 transition-all text-center"
            ><T k="register-business.18e47f52" d={"Go to Login Page"} /></a>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 rounded-xl border border-[var(--wz-line)] bg-[var(--wz-soft)] text-[var(--wz-mute)] hover:text-[var(--wz-blue)] font-medium text-sm transition-all"
              ><T k="register-business.bbfa773e" d={"Close"} /></button>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
