import { NextResponse } from "next/server";
import { UTILITY_API_BASE_URL, buildPublicApiUrl } from "@/src/config/public-env";
import { applyAdminSession, shouldUseSecureCookies } from "@/src/lib/admin-auth";
import { sessionsConfigured } from "@/src/lib/session-token";

// Ten attempts per address in ten minutes, to slow down password guessing.
const attempts = new Map<string, number[]>();

export async function POST(request: Request) {
  const who = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",").pop()?.trim() ?? "unknown";
  const now = Date.now();
  const recent = (attempts.get(who) ?? []).filter((at) => now - at < 10 * 60_000);
  if (recent.length >= 10) {
    return NextResponse.json({ message: "Too many attempts. Try again in a few minutes." }, { status: 429 });
  }
  if (attempts.size > 5000) attempts.clear();
  attempts.set(who, [...recent, now]);

  const secureCookies = shouldUseSecureCookies(request);
  const body = (await request.json()) as { username?: string; password?: string };
  const username = body.username?.trim();
  const password = body.password;

  if (!username || !password) {
    return NextResponse.json(
      { message: "Username and password are required." },
      { status: 400 },
    );
  }

  if (!sessionsConfigured()) {
    return NextResponse.json(
      { message: "Sign-in is not set up: add ADMIN_SESSION_SECRET (32 characters or more) on the server." },
      { status: 503 },
    );
  }

  try {
    const upstreamResponse = await fetch(
      buildPublicApiUrl(UTILITY_API_BASE_URL, "/super-admin/login"),
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
        cache: "no-store",
      },
    );

    const payload = (await upstreamResponse.json().catch(() => null)) as
      | {
          status?: string;
          message?: string;
          data?: {
            username?: string;
            email?: string;
            role?: string;
            token?: string;
          };
        }
      | null;

    if (!upstreamResponse.ok) {
      return NextResponse.json(
        { message: payload?.message ?? "Invalid admin credentials." },
        { status: upstreamResponse.status === 401 ? 401 : 502 },
      );
    }

    const adminIdentifier =
      payload?.data?.email ??
      payload?.data?.username ??
      username;

    const response = NextResponse.json({
      status: payload?.status ?? "success",
      message: payload?.message ?? "Login successful",
      data: {
        username: payload?.data?.username ?? username,
        email: payload?.data?.email ?? adminIdentifier,
        role: payload?.data?.role ?? "super-admin",
        token: payload?.data?.token ?? "",
      },
    });

    await applyAdminSession(response, adminIdentifier, secureCookies);
    return response;
  } catch {
    return NextResponse.json(
      { message: "Admin login service is unavailable." },
      { status: 502 },
    );
  }
}
