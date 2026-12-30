"use client";

import { T, useSiteText } from "@/src/components/website/site-text";
import PolicyModalTrigger from "@/src/components/website/policy-modal-trigger";
import SocialAuthButtons from "@/src/components/website/social-auth-buttons";
import { RECAPTCHA_SITE_KEY } from "@/src/config/public-env";
import { persistWebsiteLogin, getStoredWebsiteUser, findAccountType, resolveWebsiteAccountType, getWebsiteHubType } from "@/src/features/auth/website-auth";
import { getHubLoginUrl } from "@/src/features/auth/user-type";
import {
  requestPasswordReset,
  submitSignin,
  submitBusinessSignin,
} from "@/src/services/website-auth-service";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FormEvent, useEffect, useRef, useState } from "react";

type LoginView = "login" | "reset" | "success";

type LoginForm = {
  username: string;
  password: string;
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

  return "Something went wrong. Please try again.";
}

export default function LoginPage() {
  const tx = useSiteText();
  const searchParams = useSearchParams();
  const [view, setView] = useState<LoginView>("login");
  const [loginForm, setLoginForm] = useState<LoginForm>({ username: "", password: "" });
  const [resetEmail, setResetEmail] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isSendingResetLink, setIsSendingResetLink] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [recaptchaToken, setRecaptchaToken] = useState("");
  const [recaptchaLoaded, setRecaptchaLoaded] = useState(false);
  const recaptchaContainerRef = useRef<HTMLDivElement | null>(null);
  const recaptchaWidgetIdRef = useRef<number | null>(null);

  const typeParam = searchParams?.get("user_type") || searchParams?.get("type") || "";
  const isBusinessLogin = typeParam === "business";

  const oauthError = searchParams?.get("oauth_error");
  const oauthLoginEmail = searchParams?.get("oauth_email");
  const oauthProvider = searchParams?.get("oauth_provider");
  const oauthLogin = searchParams?.get("oauth_login") === "1";

  useEffect(() => {
    if (!oauthError) return;
    setErrorMessage(oauthError);
    setSuccessMessage("");
  }, [oauthError]);

  useEffect(() => {
    if (!oauthLogin || !oauthLoginEmail) return;

    const providerLabel = oauthProvider
      ? oauthProvider.charAt(0).toUpperCase() + oauthProvider.slice(1)
      : "your social account";

    setLoginForm((previous) => ({ ...previous, username: oauthLoginEmail }));
    setErrorMessage("");
    setSuccessMessage(`Verified with ${providerLabel}. Enter your password to continue.`);
  }, [oauthLogin, oauthLoginEmail, oauthProvider]);

  const inputClassName =
    "w-full bg-[#FFFFFF05] border border-[var(--wz-line)] rounded-xl px-3 md:px-4 py-2 md:py-3 text-[var(--wz-navy)] placeholder:text-[var(--wz-mute)] text-sm focus:outline-none focus:border-[var(--wz-blue2)] transition-colors";

  const resetRecaptchaWidget = () => {
    setRecaptchaToken("");

    if (window.grecaptcha && recaptchaWidgetIdRef.current !== null) {
      window.grecaptcha.reset(recaptchaWidgetIdRef.current);
    }
  };

  useEffect(() => {
    if (view !== "login") {
      recaptchaWidgetIdRef.current = null;
      setRecaptchaToken("");
    }
  }, [view]);

  useEffect(() => {
    if (
      view !== "login" ||
      !recaptchaLoaded ||
      !recaptchaContainerRef.current ||
      recaptchaWidgetIdRef.current !== null
    ) {
      return;
    }

    const renderRecaptcha = () => {
      if (!window.grecaptcha || !recaptchaContainerRef.current) {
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
  }, [recaptchaLoaded, view]);

  useEffect(() => {
    const scriptId = "google-recaptcha-script";
    let pollTimer: number | null = null;

    const markRecaptchaAsLoaded = () => {
      if (window.grecaptcha && typeof window.grecaptcha.render === "function") {
        setRecaptchaLoaded(true);
      }
    };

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

  const handleLoginSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!loginForm.username.trim() || !loginForm.password.trim()) {
      setErrorMessage("Please fill in username and password.");
      return;
    }

    if (!recaptchaToken) {
      setErrorMessage("Please complete the reCAPTCHA.");
      return;
    }

    setIsLoggingIn(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const storedAccountType = findAccountType(getStoredWebsiteUser());
      const accountType =
        isBusinessLogin ||
        (storedAccountType
          ? storedAccountType === "business"
          : Boolean(getStoredWebsiteUser()?.org_id))
          ? "business"
          : "developer";

      const signin = accountType === "business" ? submitBusinessSignin : submitSignin;

      const responseData = await signin({
        username: loginForm.username.trim(),
        password: loginForm.password,
        recaptcha_token: recaptchaToken,
      });

      if (!responseData?.success) {
        throw new Error(responseData?.message || "Unable to log in right now.");
      }

      persistWebsiteLogin(responseData as Record<string, unknown>, accountType);
      await resolveWebsiteAccountType().catch(() => {});
      setView("success");
      setSuccessMessage("Login successful. You can continue to the hub now.");
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsLoggingIn(false);
      resetRecaptchaWidget();
    }
  };

  const handleResetPassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!resetEmail.trim()) {
      setErrorMessage("Please enter your email address.");
      setSuccessMessage("");
      return;
    }

    setIsSendingResetLink(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const responseData = await requestPasswordReset(
        { email: resetEmail.trim() },
        isBusinessLogin ? "business" : "developer",
      );

      if (!responseData?.success) {
        throw new Error(responseData?.message || "Unable to send the password reset link.");
      }

      setSuccessMessage(
        responseData?.message || "Password reset link sent to your email address.",
      );
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsSendingResetLink(false);
    }
  };

  return (
    <main>
      <section className="bg-white text-[var(--wz-navy)] py-10 md:py-20 px-4 min-h-screen flex items-center justify-center font-sans relative overflow-hidden">

        <div className="w-full max-w-xl border border-[var(--wz-line)] rounded-2xl p-4 md:p-6 lg:p-10 shadow-2xl relative z-10 bg-[var(--wz-soft)]">
          <h2 className="text-xl md:text-2xl mb-2"><T k="login.4e5a2893" d={"Login"} /></h2>
          <p className="text-sm text-[var(--wz-mute)] mb-6">
            {view === "login" &&
              (isBusinessLogin
                ? "Sign in to your business account."
                : "Sign in with your username and password.")}
            {view === "reset" && "Enter your email address and we will send you a password reset link."}
            {view === "success" && "Your request was completed successfully."}
          </p>

          {errorMessage ? (
            <div className="mb-4 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
              {errorMessage}
            </div>
          ) : null}

          {successMessage ? (
            <div className="mb-4 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              {successMessage}
            </div>
          ) : null}

          {view === "success" ? (
            <div className="space-y-4">
              <a
                href={getHubLoginUrl()}
                className="block w-full rounded-xl px-4 py-3 text-center text-sm font-medium text-white transition-all hover:scale-[1.02] bg-[var(--wz-blue)]"
              ><T k="login.c59caa94" d={"Continue to Hub"} /></a>
              <button
                type="button"
                onClick={() => {
                  setView("login");
                  setErrorMessage("");
                }}
                className="block w-full rounded-xl border border-[var(--wz-line)] bg-[var(--wz-soft)] px-4 py-3 text-center text-sm font-medium text-[var(--wz-navy)] transition-colors hover:bg-[var(--wz-tint)]"
              ><T k="login.b5cd3215" d={"Back to Login"} /></button>
            </div>
          ) : null}

          {view === "reset" ? (
            <form className="space-y-4 md:space-y-5 mb-3" onSubmit={handleResetPassword}>
              <div>
                <label className="block text-sm text-[var(--wz-mute)] mb-2"><T k="login.09ba557f" d={"Email Address"} />{" "}<span className="text-[var(--wz-navy)]">*</span>
                </label>
                <input
                  type="email"
                  name="email"
                  value={resetEmail}
                  onChange={(event) => setResetEmail(event.target.value)}
                  placeholder={tx("login.379e6a4c", "john@wiiz.ai")}
                  className={inputClassName}
                />
              </div>

              <button
                type="submit"
                disabled={isSendingResetLink}
                className="w-full disabled:opacity-70 disabled:cursor-not-allowed hover:scale-105 text-white py-2.5 md:py-3.5 rounded-xl text-sm font-medium transition-all shadow-lg mt-2 bg-[var(--wz-blue)]"
              >
                {isSendingResetLink ? <T k="login.1b1f13fc" d={"Sending Reset Link..."} /> : <T k="login.987be452" d={"Send Reset Link"} />}
              </button>

              <button
                type="button"
                onClick={() => {
                  setView("login");
                  setErrorMessage("");
                  setSuccessMessage("");
                }}
                className="w-full rounded-xl border border-[var(--wz-line)] bg-[var(--wz-soft)] px-4 py-3 text-sm font-medium text-[var(--wz-navy)] transition-colors hover:bg-[var(--wz-tint)]"
              ><T k="login.b5cd3215" d={"Back to Login"} /></button>
            </form>
          ) : null}

          {view === "login" ? (
            <form className="space-y-4 md:space-y-5 mb-3" onSubmit={handleLoginSubmit}>
              <div>
                <label className="block text-sm text-[var(--wz-mute)] mb-2"><T k="login.84c29015" d={"Username"} />{" "}<span className="text-[var(--wz-navy)]">*</span>
                </label>
                <input
                  type="text"
                  name="username"
                  value={loginForm.username}
                  onChange={(event) =>
                    setLoginForm((previous) => ({ ...previous, username: event.target.value }))
                  }
                  placeholder={tx("login.c2c1706d", "Enter your username")}
                  className={inputClassName}
                />
              </div>

              <div>
                <label className="block text-sm text-[var(--wz-mute)] mb-2"><T k="login.8be3c943" d={"Password"} />{" "}<span className="text-[var(--wz-navy)]">*</span>
                </label>
                <input
                  type="password"
                  name="password"
                  value={loginForm.password}
                  onChange={(event) =>
                    setLoginForm((previous) => ({ ...previous, password: event.target.value }))
                  }
                  placeholder={tx("login.1378167d", "Enter your password")}
                  className={inputClassName}
                />
              </div>

              <div>
                <label className="block text-sm text-[var(--wz-mute)] mb-2"><T k="login.f098a2b9" d={"Verify you are human"} />{" "}<span className="text-[var(--wz-navy)]">*</span>
                </label>
                <div className="w-full overflow-hidden">
                  <div
                    ref={recaptchaContainerRef}
                    className="min-h-[72px] sm:min-h-[78px] inline-flex origin-left scale-[0.92] sm:scale-100 rounded-md overflow-hidden"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoggingIn}
                className="w-full disabled:opacity-70 disabled:cursor-not-allowed hover:scale-105 text-white py-2.5 md:py-3.5 rounded-xl text-sm font-medium transition-all shadow-lg mt-2 bg-[var(--wz-blue)]"
              >
                {isLoggingIn ? <T k="login.2b01abd3" d={"Logging in..."} /> : <T k="login.4e5a2893" d={"Login"} />}
              </button>

              <SocialAuthButtons
                intent="login"
                userType={isBusinessLogin ? "business" : "developer"}
                variant="icons"
              />
            </form>
          ) : null}

          <div className="text-center space-y-3">
            {view === "login" ? (
              <>
                <p className="text-xs text-[var(--wz-mute)]"><T k="login.f838dc11" d={"Don't have an account?"} />{" "}
                  <Link
                    href={isBusinessLogin ? "/register?user_type=business" : "/register"}
                    className="text-[var(--wz-navy)] hover:underline transition-all"
                  ><T k="login.7dbf3de2" d={"Create one"} /></Link>
                </p>
                <p className="text-xs text-[var(--wz-mute)]">
                  <button
                    type="button"
                    onClick={() => {
                      setView("reset");
                      setErrorMessage("");
                      setSuccessMessage("");
                      resetRecaptchaWidget();
                    }}
                    className="text-[var(--wz-navy)] hover:underline transition-all"
                  ><T k="login.4c29f7f0" d={"Forgot password?"} /></button>
                </p>
              </>
            ) : null}

            <p className="text-[0.75rem] text-[var(--wz-mute)] px-4"><T k="login.fda4fac5" d={"By continuing, you agree to our"} />{" "}
              <PolicyModalTrigger
                policy="terms"
                className="text-[var(--wz-mute)] hover:text-[var(--wz-blue)] underline"
              ><T k="login.894031ed" d={"Terms and Conditions"} /></PolicyModalTrigger>{" "}<T k="login.cffa50a3" d={"and"} />{" "}
              <PolicyModalTrigger
                policy="privacy"
                className="text-[var(--wz-mute)] hover:text-[var(--wz-blue)] underline"
              ><T k="login.9db108ba" d={"Privacy Policy"} /></PolicyModalTrigger>
              .
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
