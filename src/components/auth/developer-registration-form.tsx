"use client";

import { recordAcceptance } from "@/src/lib/record-acceptance";
import { T, useSiteText } from "@/src/components/website/site-text";
import PolicyModalTrigger from "@/src/components/website/policy-modal-trigger";
import SocialAuthButtons from "@/src/components/website/social-auth-buttons";
import { RECAPTCHA_SITE_KEY, DEVELOPER_FREE_PLAN_CODE } from "@/src/config/public-env";
import { DEVELOPER_LOGIN_URL } from "@/src/features/auth/website-auth";
import { usePlanCodes } from "@/src/hooks/use-plan-codes";
import { requestSignupOtp, verifyOtp, submitSignup, checkUserExists } from "@/src/services/website-auth-service";
import { CheckCircle2, CircleAlert, Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FormEvent, useEffect, useRef, useState } from "react";

export type DeveloperFormData = {
  first_name: string;
  last_name: string;
  username: string;
  password: string;
};

export type DeveloperRegistrationFormProps = {
  planId?: number;
  planName?: string;
  onSuccess?: () => void;
  onClose?: () => void;
  showPlanBadge?: boolean;
  initialEmail?: string;
  onStepChange?: (step: RegisterStep) => void;
};

type RegisterStep = "email" | "otp" | "details" | "success";
type PasswordStrength = "weak" | "moderate" | "strong";

const initialSignupForm: DeveloperFormData = {
  first_name: "",
  last_name: "",
  username: "",
  password: "",
};

const OTP_RESEND_COOLDOWN_SECONDS = 300;
const STRONG_PASSWORD_REGEX =
  /^(?=.*?[A-Z])(?=.*?[a-z])(?=.*?[0-9])(?=.*?[#?!@$%^&*-]).{8,}$/;

function getErrorMessage(error: unknown) {
  if (error instanceof Error) {
    return error.message;
  }
  return "Something went wrong. Please try again.";
}

function mapApiErrorField(message: string): string | null {
  const lower = message.toLowerCase();
  if (/otp|verification code/.test(lower)) return "otp";
  if (/username/.test(lower)) return "username";
  if (/email/.test(lower)) return "email";
  if (/password/.test(lower)) return "password";
  if (/recaptcha|captcha|human/.test(lower)) return "captcha";
  if (/first name/.test(lower)) return "first_name";
  if (/last name/.test(lower)) return "last_name";
  return null;
}

function getPasswordChecks(password: string) {
  return {
    minLength: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    digit: /[0-9]/.test(password),
    specialCharacter: /[#?!@$%^&*-]/.test(password),
  };
}

function getPasswordStrength(password: string): PasswordStrength {
  const checks = getPasswordChecks(password);
  const passedChecks = Object.values(checks).filter(Boolean).length;

  if (!password) return "weak";
  if (STRONG_PASSWORD_REGEX.test(password)) return "strong";
  if (password.length >= 8 && passedChecks >= 3) return "moderate";
  return "weak";
}

export default function DeveloperRegistrationForm({
  planId = 1,
  planName = "Starter Plan",
  onSuccess,
  onClose,
  showPlanBadge = true,
  initialEmail = "",
  onStepChange,
}: DeveloperRegistrationFormProps) {
  const tx = useSiteText();
  const searchParams = useSearchParams();
  const { defaults: planDefaults } = usePlanCodes();
  const [step, setStep] = useState<RegisterStep>("email");
  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState("");
  const [formData, setFormData] = useState<DeveloperFormData>(initialSignupForm);
  const [hasAcceptedPolicies, setHasAcceptedPolicies] = useState(false);
  const [loading, setLoading] = useState<"otp" | "signup" | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [showPassword, setShowPassword] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [resendCountdown, setResendCountdown] = useState(0);
  const [showPasswordHint, setShowPasswordHint] = useState(false);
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
        first_name: oauthFirstName ?? previous.first_name,
        last_name: oauthLastName ?? previous.last_name,
        username: oauthUsername ?? oauthEmail,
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

  const clearFieldError = (field: string) => {
    setFieldErrors((previous) => {
      if (!previous[field]) return previous;
      const next = { ...previous };
      delete next[field];
      return next;
    });
  };

  const sendOtp = async () => {
    setErrorMessage("");
    setFieldErrors({});

    if (!email.trim()) {
      setFieldErrors({ email: "Please enter your email address." });
      return;
    }

    setLoading("otp");
    setSuccessMessage("");

    try {
      // Check if user already exists before sending OTP
      const userExists = await checkUserExists(email.trim(), "developer");
      if (userExists) {
        setFieldErrors({ email: "This email is already registered. Please log in instead." });
        setLoading(null);
        return;
      }

      await requestSignupOtp({ email: email.trim() });
      window.onOtpSent?.();

      setStep("otp");
      setResendCountdown(OTP_RESEND_COOLDOWN_SECONDS);
      setSuccessMessage("OTP sent successfully. Please check your email.");
    } catch (error) {
      const errStr = getErrorMessage(error);
      window.onOtpFailed?.("OTP_SEND_FAILED", errStr);
      const field = mapApiErrorField(errStr);
      if (field === "email") {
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
      await verifyOtp({ email: email.trim(), otp: otp.trim() });
      setFormData((previous) => ({
        ...previous,
        username: email.trim(),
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

  const handleSignup = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const isOAuthSignup = searchParams?.get("oauth_verified") === "1" && Boolean(searchParams?.get("oauth_provider"));

    const errors: Record<string, string> = {};
    if (!formData.first_name) {
      errors.first_name = "First Name is required.";
    }
    if (!formData.last_name) {
      errors.last_name = "Last Name is required.";
    }
    if (!formData.username) {
      errors.username = "Username is required.";
    }
    if (!formData.password) {
      errors.password = "Password is required.";
    } else if (!STRONG_PASSWORD_REGEX.test(formData.password)) {
      errors.password =
        "Please enter a strong password with at least 8 characters, uppercase, lowercase, number, and special character.";
    }
    if (!recaptchaToken) {
      errors.captcha = "Please complete the reCAPTCHA verification.";
    }
    if (!hasAcceptedPolicies) {
      errors.policies = "Please accept the Terms and Conditions and Privacy Policy.";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setErrorMessage("");
      return;
    }

    setLoading("signup");
    setErrorMessage("");
    setFieldErrors({});
    setSuccessMessage("");

    try {
      const signupResponse = await submitSignup({
        userType: "developer",
        user_type: "developer",
        plan_id: planId,
        plan_name: planName,
        first_name: formData.first_name,
        last_name: formData.last_name,
        username: formData.username,
        email: email.trim(),
        password: formData.password,
        plan: "free_trial",
        recaptcha_token: recaptchaToken,
        otp: otp.trim() ? otp.trim() : undefined,
        login_type: isOAuthSignup ? "social" : undefined,
      });

      const method = isOAuthSignup ? "social" : "email";
      recordAcceptance({
        event: "signup", email: email.trim(), name: `${formData.first_name} ${formData.last_name}`,
        accountType: "developer", plan: planName, method, ticked: true,
      });
      const teamId =
        (signupResponse as { team_id?: string | number })?.team_id ??
        ((signupResponse as { data?: { team_id?: string | number } })?.data?.team_id ?? null);

      if (teamId !== null) {
        window.trackEvent?.("signup_complete", {
          method,
          account_type: "developer",
          plan_id: planId,
          plan_name: planName,
          team_id: String(teamId),
        });
      } else {
        window.onSignupComplete?.(method, "developer");
      }

      setStep("success");
      setSuccessMessage("Your developer account has been created successfully.");
      setFormData(initialSignupForm);
      setHasAcceptedPolicies(false);
      setRecaptchaToken("");
      setErrorMessage("");
      setFieldErrors({});

      if (window.grecaptcha && recaptchaWidgetIdRef.current !== null) {
        window.grecaptcha.reset(recaptchaWidgetIdRef.current);
      }

      onSuccess?.();
    } catch (error) {
      const errStr = getErrorMessage(error);
      window.onOtpFailed?.("OTP_VERIFY_OR_SIGNUP_FAILED", errStr);
      const apiError = error as { field?: string; status?: number };
      const field = (apiError.field ? mapApiErrorField(apiError.field) : null) ?? mapApiErrorField(errStr);

      if (field) {
        setFieldErrors({ [field]: errStr });
      }
      // Only fall back to the top-level banner when no field could be highlighted.
      if (!field || (field === "otp" && step !== "otp")) {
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
  const usernameInputClassName = `${inputClassName} border-[var(--wz-line)] bg-[var(--wz-soft)] text-[var(--wz-mute)] cursor-default`;
  const passwordStrength = getPasswordStrength(formData.password);
  const passwordStrengthConfig = {
    weak: { label: "Weak", textClassName: "text-red-700" },
    moderate: { label: "Moderate", textClassName: "text-orange-300" },
    strong: { label: "Strong", textClassName: "text-emerald-700" },
  } as const;
  const activePasswordStrength = passwordStrengthConfig[passwordStrength];
  const passwordStrengthText = formData.password
    ? `Your password is ${activePasswordStrength.label.toLowerCase()}.`
    : "Enter a password.";
  const resendLabel =
    resendCountdown > 0
      ? `Resend in ${String(Math.floor(resendCountdown / 60)).padStart(2, "0")}:${String(
          resendCountdown % 60,
        ).padStart(2, "0")}`
      : "Resend";

  return (
    <div className="w-full">
      {showPlanBadge && (
        <div className="mb-4 flex items-center justify-center">
          <span className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-[var(--wz-blue)]/30 border border-[var(--wz-blue-light)]/40 text-[var(--wz-blue2)] text-xs sm:text-sm font-semibold tracking-wide"><T k="register-developer.913daae7" d={"Selected Plan:"} />{" "}{planName}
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
            <label className="block text-xs sm:text-sm font-medium text-[var(--wz-mute)] mb-1.5"><T k="register-developer.cbd50813" d={"Verify your Email ID"} />{" "}<span className="text-[var(--wz-navy)]">*</span>
            </label>
            <input
              type="email"
              name="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                clearFieldError("email");
              }}
              placeholder={tx("register-developer.cbd50813", "Verify your Email ID")}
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
            {loading === "otp" ? <T k="register-developer.adf8e8ba" d={"Sending OTP..."} /> : <T k="register-developer.6de63473" d={"Send OTP"} />}
          </button>

          <SocialAuthButtons intent="signup" userType="developer" variant="icons" />

          <p className="text-center text-sm text-[var(--wz-mute)] pt-1"><T k="register-developer.8559034a" d={"Already have an account?"} />{" "}
            <a href={DEVELOPER_LOGIN_URL} className="text-[var(--wz-blue2)] hover:underline font-medium"><T k="register-developer.f7c400ed" d={"Log in"} /></a>
          </p>

          <p className="text-center text-xs text-gray-500"><T k="register-developer.fda4fac5" d={"By continuing, you agree to our"} />{" "}
            <PolicyModalTrigger policy="terms" className="text-[var(--wz-mute)] underline hover:text-[var(--wz-blue)]"><T k="register-developer.894031ed" d={"Terms and Conditions"} /></PolicyModalTrigger>{" "}<T k="register-developer.cffa50a3" d={"and"} />{" "}
            <PolicyModalTrigger policy="privacy" className="text-[var(--wz-mute)] underline hover:text-[var(--wz-blue)]"><T k="register-developer.9db108ba" d={"Privacy Policy"} /></PolicyModalTrigger>{" "}
            <span className="text-[var(--wz-navy)]">*</span>
          </p>
        </form>
      ) : null}

      {step === "otp" ? (
        <form className="space-y-4 sm:space-y-5 py-2" onSubmit={handleOtpSubmit}>
          <div>
            <label className="block text-xs sm:text-sm font-medium text-[var(--wz-mute)] mb-1.5"><T k="register-developer.cbd50813" d={"Verify your Email ID"} />{" "}<span className="text-[var(--wz-navy)]">*</span>
            </label>
            <input type="email" value={email} readOnly className={`${inputClassName} opacity-70`} />
          </div>

          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="block text-xs sm:text-sm font-medium text-[var(--wz-mute)]"><T k="register-developer.50cdc18b" d={"Verification Code"} />{" "}<span className="text-[var(--wz-navy)]">*</span>
              </label>
              <button
                type="button"
                onClick={sendOtp}
                disabled={loading === "otp" || resendCountdown > 0}
                className="text-xs text-[var(--wz-blue2)] hover:underline disabled:no-underline disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading === "otp" ? <T k="register-developer.c338c191" d={"Sending..."} /> : resendLabel}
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
              placeholder={tx("register-developer.50cdc18b", "Verification Code")}
              className={otpHintClassName}
            />
            {fieldErrors.otp ? (
              <p className="mt-1.5 text-xs text-red-700">{fieldErrors.otp}</p>
            ) : null}
          </div>

          <button
            type="submit"
            className="w-full bg-[var(--wz-blue)] hover:scale-[1.02] text-white py-3 rounded-xl text-sm sm:text-base font-semibold transition-all shadow-lg mt-2"
          ><T k="register-developer.603a2ee7" d={"Verify OTP"} /></button>
        </form>
      ) : null}

      {step === "details" ? (
        <form className="space-y-4 py-2" onSubmit={handleSignup}>
          <div className="flex items-center gap-3 my-1">
            <span className="text-xs sm:text-sm font-semibold text-[var(--wz-mute)] tracking-wide capitalize"><T k="register-developer.ad12e422" d={"Personal Information"} /></span>
            <div className="flex-1 h-px bg-[var(--wz-tint)]" />
          </div>

          <div className="grid gap-3 sm:gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs sm:text-sm font-medium text-[var(--wz-mute)] mb-1.5"><T k="register-developer.b6ea992a" d={"First Name"} />{" "}<span className="text-[var(--wz-navy)]">*</span>
              </label>
              <input
                type="text"
                name="first_name"
                value={formData.first_name}
                onChange={(event) => {
                  setFormData((prev) => ({ ...prev, first_name: event.target.value }));
                  clearFieldError("first_name");
                }}
                placeholder={tx("register-developer.b6ea992a", "First Name")}
                className={inputClassName}
              />
              {fieldErrors.first_name ? (
                <p className="mt-1.5 text-xs text-red-700">{fieldErrors.first_name}</p>
              ) : null}
            </div>

            <div>
              <label className="block text-xs sm:text-sm font-medium text-[var(--wz-mute)] mb-1.5"><T k="register-developer.863cb39f" d={"Last Name"} />{" "}<span className="text-[var(--wz-navy)]">*</span>
              </label>
              <input
                type="text"
                name="last_name"
                value={formData.last_name}
                onChange={(event) => {
                  setFormData((prev) => ({ ...prev, last_name: event.target.value }));
                  clearFieldError("last_name");
                }}
                placeholder={tx("register-developer.863cb39f", "Last Name")}
                className={inputClassName}
              />
              {fieldErrors.last_name ? (
                <p className="mt-1.5 text-xs text-red-700">{fieldErrors.last_name}</p>
              ) : null}
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs sm:text-sm font-medium text-[var(--wz-mute)] mb-1.5"><T k="register-developer.84c29015" d={"Username"} />{" "}<span className="text-[var(--wz-navy)]">*</span>
              </label>
              <input
                type="text"
                name="username"
                value={formData.username}
                readOnly
                aria-readonly
                placeholder={tx("register-developer.84c29015", "Username")}
                className={usernameInputClassName}
              />
              {fieldErrors.username ? (
                <p className="mt-1.5 text-xs text-red-700">{fieldErrors.username}</p>
              ) : null}
            </div>

            <div className="md:col-span-2">
              <label className="mb-1.5 block text-xs sm:text-sm font-medium text-[var(--wz-mute)]"><T k="register-developer.61376163" d={"Verified Email ID"} />{" "}<span className="text-[var(--wz-navy)]">*</span>
              </label>
              <input type="email" value={email} readOnly className={`${inputClassName} opacity-80`} />
            </div>

            <div className="md:col-span-2">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label className="block text-xs sm:text-sm font-medium text-[var(--wz-mute)]"><T k="register-developer.8be3c943" d={"Password"} />{" "}<span className="text-[var(--wz-navy)]">*</span>
                </label>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowPasswordHint((previous) => !previous)}
                    className="flex h-6 w-6 items-center justify-center rounded-full border border-[var(--wz-line)] bg-[var(--wz-soft)] text-[var(--wz-mute)] transition-colors hover:bg-[var(--wz-tint)] hover:text-[var(--wz-blue)]"
                    aria-label={tx("register-developer.cdcf11f7", "Show password requirements")}
                  >
                    <CircleAlert className="h-3.5 w-3.5" />
                  </button>
                  {showPasswordHint ? (
                    <div className="absolute right-0 top-8 z-20 w-72 rounded-xl border border-[var(--wz-line)] bg-white p-3.5 text-xs text-[var(--wz-mute)] shadow-2xl">
                      <p className="mb-1.5 font-medium text-[var(--wz-navy)]"><T k="register-developer.122ea213" d={"Enter a strong password with:"} /></p>
                      <p><T k="register-developer.1fe494b2" d={"At least 8 characters"} /></p>
                      <p><T k="register-developer.47aada2a" d={"Uppercase & lowercase letters"} /></p>
                      <p><T k="register-developer.6e983c1c" d={"At least one digit & special character"} /></p>
                    </div>
                  ) : null}
                </div>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={formData.password}
                  onChange={(event) => {
                    setFormData((prev) => ({ ...prev, password: event.target.value }));
                    clearFieldError("password");
                  }}
                  placeholder={tx("register-developer.8be3c943", "Password")}
                  className={`${inputClassName} pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((previous) => !previous)}
                  className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-[var(--wz-mute)] transition-colors hover:text-[var(--wz-mute)]"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  title={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {fieldErrors.password ? (
                <p className="mt-1.5 text-xs text-red-700">{fieldErrors.password}</p>
              ) : (
                <p className={`mt-1.5 text-xs ${activePasswordStrength.textClassName}`}>{passwordStrengthText}</p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs sm:text-sm font-medium text-[var(--wz-mute)] mb-1.5"><T k="register-developer.f098a2b9" d={"Verify you are human"} />{" "}<span className="text-[var(--wz-navy)]">*</span>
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
            <span><T k="register-developer.fdd995f7" d={"I agree to the"} />{" "}
              <PolicyModalTrigger policy="terms" className="text-[var(--wz-mute)] underline transition-colors hover:text-[var(--wz-blue)]"><T k="register-developer.894031ed" d={"Terms and Conditions"} /></PolicyModalTrigger>{" "}<T k="register-developer.cffa50a3" d={"and"} />{" "}
              <PolicyModalTrigger policy="privacy" className="text-[var(--wz-mute)] underline transition-colors hover:text-[var(--wz-blue)]"><T k="register-developer.9db108ba" d={"Privacy Policy"} /></PolicyModalTrigger>{" "}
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
            {loading === "signup" ? <T k="register-developer.2b6226c6" d={"Creating Account..."} /> : <T k="register-developer.eff4fd86" d={"Create Account"} />}
          </button>
        </form>
      ) : null}

      {step === "success" ? (
        <div className="text-center py-6 space-y-4">
          <CheckCircle2 className="w-14 h-14 text-emerald-700 mx-auto animate-bounce" />
          <h3 className="text-xl font-bold text-[var(--wz-navy)]"><T k="register-developer.c4138022" d={"Account Created!"} /></h3>
          <p className="text-sm text-emerald-700">{successMessage}</p>
          <div className="pt-3 flex flex-col sm:flex-row gap-3 justify-center">
            <a
              href={DEVELOPER_LOGIN_URL}
              className="px-6 py-2.5 rounded-xl bg-[var(--wz-blue)] text-white font-semibold text-sm hover:opacity-90 transition-all text-center"
            ><T k="register-developer.ad8c104e" d={"WiiZ Application"} /></a>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 rounded-xl border border-[var(--wz-line)] bg-[var(--wz-soft)] text-[var(--wz-mute)] hover:text-[var(--wz-blue)] font-medium text-sm transition-all"
              ><T k="register-developer.bbfa773e" d={"Close"} /></button>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
