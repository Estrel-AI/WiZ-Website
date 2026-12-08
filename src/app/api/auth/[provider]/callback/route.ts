import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import {
  createEmailVerifiedToken,
  getOAuthProfileFromCode,
  getOAuthStateCookieName,
  isOAuthProvider,
  verifyOAuthStateToken,
  type OAuthUserType,
} from "@/src/lib/oauth";
import { AUTH_API_BASE_URL, BUSINESS_AUTH_API_BASE_URL, buildPublicApiUrl } from "@/src/config/public-env";
import type { UserRegisteredResponse } from "@/src/types/auth";

export const runtime = "nodejs";

type OAuthIntent = "login" | "signup";

async function checkLegacyUserRegistered(
  email: string,
  userType: "developer" | "business",
): Promise<boolean | null> {
  const baseUrl = userType === "business" ? BUSINESS_AUTH_API_BASE_URL : AUTH_API_BASE_URL;
  const query = new URLSearchParams({ email }).toString();
  const response = await fetch(buildPublicApiUrl(baseUrl, `/user_registered?${query}`), {
    method: "GET",
    cache: "no-store",
  });

  if (!response.ok) {
    return null;
  }

  const responseData = (await response.json().catch(() => null)) as UserRegisteredResponse | null;

  if (responseData?.status === "conflict" || responseData?.data?.status === "conflict") {
    return true;
  }

  return Boolean(
    responseData?.registered ??
      responseData?.exists ??
      responseData?.data?.registered ??
      responseData?.data?.exists,
  );
}

async function checkUserExists(email: string, userType: "developer" | "business" = "developer"): Promise<boolean> {
  const baseUrl = userType === "business" ? BUSINESS_AUTH_API_BASE_URL : AUTH_API_BASE_URL;
  const query = new URLSearchParams({ email }).toString();
  const response = await fetch(buildPublicApiUrl(baseUrl, `/check_user_exists?${query}`), {
    method: "GET",
    cache: "no-store",
  });

  const responseData = (await response.json().catch(() => null)) as { exists?: boolean; message?: string } | null;

  if (response.ok) {
    return Boolean(responseData?.exists);
  }

  const legacyResult = await checkLegacyUserRegistered(email, userType).catch(() => null);

  if (legacyResult !== null) {
    return legacyResult;
  }

  if (userType === "business") {
    // The business backend may not expose a registration-check endpoint yet;
    // treat the result as unknown instead of blocking the signup flow.
    return false;
  }

  throw new Error(responseData?.message || "Unable to check if user exists.");
}

function clearCookie(response: NextResponse, name: string) {
  response.cookies.set(name, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

function buildTargetUrl(
  request: NextRequest,
  intent: OAuthIntent,
  userType?: string,
  planId?: number,
  planName?: string,
) {
  const url = new URL(intent === "login" ? "/login" : "/register", request.url);

  if (userType) {
    url.searchParams.set("user_type", userType);
  }

  if (planId) {
    url.searchParams.set("plan_id", String(planId));
  }

  if (planName) {
    url.searchParams.set("plan_name", planName);
  }

  return url;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ provider: string }> },
) {
  const { provider: rawProvider } = await params;

  if (!isOAuthProvider(rawProvider)) {
    return NextResponse.json({ success: false, message: "Unsupported OAuth provider." }, { status: 404 });
  }

  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const providerError = request.nextUrl.searchParams.get("error");

  if (providerError) {
    return NextResponse.json(
      { success: false, message: `Authentication was cancelled: ${providerError}.` },
      { status: 400 },
    );
  }

  if (!code || !state) {
    return NextResponse.json(
      { success: false, message: "Missing OAuth callback parameters." },
      { status: 400 },
    );
  }

  const cookieStore = await cookies();
  const stateCookieName = getOAuthStateCookieName(rawProvider);
  const signedStateToken = cookieStore.get(stateCookieName)?.value;
  const statePayload = signedStateToken
    ? verifyOAuthStateToken(signedStateToken, rawProvider, state)
    : null;

  if (!signedStateToken || !statePayload) {
    return NextResponse.json(
      { success: false, message: "Your OAuth session is invalid or has expired. Please try again." },
      { status: 400 },
    );
  }

  const oauthUserType: OAuthUserType | undefined = statePayload.userType ?? statePayload.accountType;
  const oauthIntent: OAuthIntent = statePayload.intent === "login" ? "login" : "signup";

  try {
    const profile = await getOAuthProfileFromCode(rawProvider, code);
    const targetUrl = buildTargetUrl(
      request,
      oauthIntent,
      oauthUserType,
      statePayload.planId,
      statePayload.planName,
    );

    if (!profile.email) {
      targetUrl.searchParams.set("oauth_error", `We could not get your ${rawProvider} email address.`);
      const response = NextResponse.json({
        success: true,
        redirect_to: `${targetUrl.pathname}${targetUrl.search}`,
      });
      clearCookie(response, stateCookieName);
      return response;
    }

    const email = profile.email.trim().toLowerCase();
    const isRegistered = await checkUserExists(email, oauthUserType ?? "developer");

    if (oauthIntent === "login" && isRegistered === true) {
      // No social-signin endpoint exists on the auth API, so a session cannot be
      // issued from the OAuth profile. Return to the password form with the
      // verified email prefilled instead of looping through registration.
      targetUrl.searchParams.set("oauth_login", "1");
      targetUrl.searchParams.set("oauth_email", email);
      targetUrl.searchParams.set("oauth_provider", rawProvider);
    } else if (oauthIntent === "signup" && isRegistered === true) {
      targetUrl.searchParams.set("oauth_error", "This email is already registered. Please log in instead.");
    } else {
      // New account, or a business account (no lookup): use the prefilled form.
      targetUrl.searchParams.set("oauth_step", "details");
      targetUrl.searchParams.set("oauth_email", email);
      targetUrl.searchParams.set("oauth_first_name", profile.firstName);
      targetUrl.searchParams.set("oauth_last_name", profile.lastName);
      targetUrl.searchParams.set("oauth_username", email);
      targetUrl.searchParams.set("oauth_verified", "1");
      targetUrl.searchParams.set("oauth_provider", rawProvider);

      if (oauthUserType === "business") {
        targetUrl.searchParams.set(
          "oauth_verified_token",
          createEmailVerifiedToken(email, rawProvider),
        );
      }
    }

    const response = NextResponse.json({
      success: true,
      redirect_to: `${targetUrl.pathname}${targetUrl.search}`,
    });
    clearCookie(response, stateCookieName);
    return response;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to complete OAuth authentication.";

    const targetUrl = buildTargetUrl(
      request,
      oauthIntent,
      oauthUserType,
      statePayload.planId,
      statePayload.planName,
    );
    targetUrl.searchParams.set("oauth_error", message);

    const response = NextResponse.json(
      {
        success: true,
        redirect_to: `${targetUrl.pathname}${targetUrl.search}`,
      },
      { status: 200 },
    );
    clearCookie(response, stateCookieName);
    return response;
  }
}
