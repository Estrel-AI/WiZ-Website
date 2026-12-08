import { buildPublicApiUrl, AUTH_API_BASE_URL, BUSINESS_AUTH_API_BASE_URL } from "@/src/config/public-env";
import type {
  AuthApiPayload,
  GenerateOtpRequest,
  VerifyOtpRequest,
  PasswordResetRequest,
  SigninRequest,
  SignupRequest,
  UserRegisteredResponse,
} from "@/src/types/auth";

async function parseJsonResponse<T extends AuthApiPayload>(response: Response): Promise<T | null> {
  return (await response.json().catch(() => null)) as T | null;
}

function toStringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function extractApiErrorMessage(responseData: AuthApiPayload | null): string | null {
  if (!responseData) {
    return null;
  }

  const { message, errors, detail } = responseData;

  if (typeof message === "string" && message.trim()) {
    return message;
  }

  const errorList = toStringList(errors);
  if (errorList.length > 0) {
    return errorList.join(" ");
  }

  const strength = responseData.strength as { suggestions?: unknown } | undefined;
  const suggestions = toStringList(strength?.suggestions);
  if (suggestions.length > 0) {
    return suggestions.join(" ");
  }

  const detailList = toStringList(detail);
  if (detailList.length > 0) {
    return detailList.join(" ");
  }

  if (typeof detail === "string" && detail.trim()) {
    return detail;
  }

  return null;
}

export type AuthApiError = Error & {
  field?: string;
  status?: number;
  detail?: unknown[];
};

async function handleAuthResponse<T extends AuthApiPayload>(response: Response): Promise<T> {
  const responseData = await parseJsonResponse<T>(response);

  if (!response.ok) {
    const error = new Error(
      extractApiErrorMessage(responseData) || "The request could not be completed.",
    ) as AuthApiError;
    error.field = typeof responseData?.field === "string" ? responseData.field : undefined;
    error.status = response.status;
    error.detail = Array.isArray(responseData?.detail) ? responseData.detail : undefined;
    throw error;
  }

  return (responseData ?? {}) as T;
}

async function postAuthEndpoint<T extends AuthApiPayload>(
  path: string,
  payload: Record<string, unknown>,
  baseUrl: string = AUTH_API_BASE_URL,
): Promise<T> {
  const response = await fetch(buildPublicApiUrl(baseUrl, path), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    body: JSON.stringify(payload),
  });

  return handleAuthResponse<T>(response);
}

export function requestSignupOtp(payload: GenerateOtpRequest) {
  return postAuthEndpoint("generate_otp", payload);
}

export function verifyOtp(payload: VerifyOtpRequest) {
  return postAuthEndpoint("is_valid_otp", payload);
}

export { generateBusinessOtp, verifyBusinessOtp, submitBusinessSignup, submitBusinessSignin } from "./auth.service";

export function submitSignup(payload: SignupRequest) {
  return postAuthEndpoint("signup", payload);
}


export function submitSignin(payload: SigninRequest) {
  return postAuthEndpoint("signin", payload);
}

export function requestPasswordReset(
  payload: PasswordResetRequest,
  userType: "developer" | "business" = "developer",
) {
  const baseUrl = userType === "business" ? BUSINESS_AUTH_API_BASE_URL : AUTH_API_BASE_URL;
  return postAuthEndpoint("password-reset/request", payload, baseUrl);
}

export async function checkUserRegistered(email: string) {
  const query = new URLSearchParams({ email }).toString();
  const response = await fetch(buildPublicApiUrl(AUTH_API_BASE_URL, `/user_registered?${query}`), {
    method: "GET",
  });

  const responseData = await parseJsonResponse<UserRegisteredResponse>(response);

  if (!response.ok) {
    throw new Error(responseData?.message || "Unable to verify whether this email is already registered.");
  }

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

  const responseData = await parseJsonResponse<CheckUserExistsResponse>(response);

  if (!response.ok) {
    throw new Error(responseData?.message || "Unable to check if user exists.");
  }

  return Boolean(responseData?.exists);
}
