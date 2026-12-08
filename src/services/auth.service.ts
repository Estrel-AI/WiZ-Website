import { apiGet } from "./api-client";
import type { AuthApiResponse, AuthSession, BusinessSignupPayload, GenerateOtpRequest, VerifyOtpRequest } from "../types/auth.types";
import type { SigninRequest } from "../types/auth";
import { AUTH_API_BASE_URL, BUSINESS_AUTH_API_BASE_URL, buildPublicApiUrl } from "../config/public-env";

export async function fetchSession() {
  return apiGet<AuthSession>("/api/auth/session");
}

const BUSINESS_SIGNIN_BASE_URL =
  process.env.NEXT_PUBLIC_BUSINESS_SIGNIN_API_BASE_URL ||
  BUSINESS_AUTH_API_BASE_URL;

export async function generateBusinessOtp(payload: GenerateOtpRequest): Promise<AuthApiResponse> {
  const response = await fetch(`${BUSINESS_AUTH_API_BASE_URL}/generate_otp`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => null)) as AuthApiResponse | null;

  if (!response.ok) {
    throw new Error(data?.message || "Failed to generate OTP. Please try again.");
  }

  return data ?? {};
}

export async function verifyBusinessOtp(payload: VerifyOtpRequest): Promise<AuthApiResponse> {
  const response = await fetch(`${BUSINESS_AUTH_API_BASE_URL}/is_valid_otp`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => null)) as AuthApiResponse | null;

  if (!response.ok) {
    throw new Error(data?.message || "Invalid OTP. Please try again.");
  }

  return data ?? {};
}

export type CheckUserExistsResponse = {
  exists: boolean;
  message?: string;
  [key: string]: unknown;
};

export async function checkUserExists(email: string, userType: "developer" | "business" = "developer"): Promise<boolean> {
  const baseUrl = userType === "business" ? BUSINESS_AUTH_API_BASE_URL : AUTH_API_BASE_URL;
  const query = new URLSearchParams({ email }).toString();
  const response = await fetch(buildPublicApiUrl(baseUrl, `/check_user_exists?${query}`), {
    method: "GET",
  });

  const data = (await response.json().catch(() => null)) as CheckUserExistsResponse | null;

  if (!response.ok) {
    throw new Error(data?.message || "Unable to check if user exists.");
  }

  return Boolean(data?.exists);
}

export type BusinessSignupError = Error & {
  field?: string;
  status?: number;
  detail?: unknown[];
};

export async function submitBusinessSignup(payload: BusinessSignupPayload): Promise<AuthApiResponse> {
  const response = await fetch(`${BUSINESS_AUTH_API_BASE_URL}/signup`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => null)) as AuthApiResponse | null;

  if (!response.ok) {
    const message =
      typeof data?.message === "string" && data.message.trim()
        ? data.message
        : "Business signup failed. Please try again.";
    const err = new Error(message) as BusinessSignupError;
    err.field = typeof data?.field === "string" ? data.field : undefined;
    err.status = response.status;
    err.detail = Array.isArray(data?.detail) ? data.detail : undefined;
    throw err;
  }

  return data ?? {};
}

export async function checkBusinessUserRegistered(email: string): Promise<boolean | null> {
  const query = new URLSearchParams({ email }).toString();
  const response = await fetch(`${BUSINESS_AUTH_API_BASE_URL}/user_registered?${query}`, {
    method: "GET",
    cache: "no-store",
  });

  if (!response.ok) {
    // The business backend does not expose a registration-check endpoint yet;
    // treat the result as unknown instead of blocking the signup flow.
    return null;
  }

  const responseData = (await response.json().catch(() => null)) as
    | { status?: string; message?: string; registered?: boolean; exists?: boolean; data?: { status?: string; registered?: boolean; exists?: boolean } }
    | null;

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

export async function submitBusinessSignin(payload: SigninRequest): Promise<AuthApiResponse> {
  const response = await fetch(`${BUSINESS_SIGNIN_BASE_URL}/signin`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => null)) as AuthApiResponse | null;

  if (!response.ok) {
    const msg = data?.message || "Business login failed. Please try again.";
    const err = new Error(msg) as Error & { detail?: unknown[]; field?: string };
    err.detail = (data?.detail as unknown[]) || undefined;
    err.field = (data?.field as string) || undefined;
    throw err;
  }

  return data ?? {};
}

