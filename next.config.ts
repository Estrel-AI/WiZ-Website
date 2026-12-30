import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  output: "standalone",
  // Showcase videos are uploaded through /api/admin, which passes the middleware.
  experimental: { proxyClientMaxBodySize: "25mb" },
  async redirects() {
    return [
      // The AI Agents list is now Solutions. Individual agent pages stay at their own links.
      { source: "/ai-agents", destination: "/solutions", permanent: false },
      {
        source: "/admin/home-use-case-header",
        destination: "/admin/home-use-cases",
        permanent: true,
      },
      {
        source: "/admin/home-use-case-cards",
        destination: "/admin/home-use-cases",
        permanent: true,
      },
    ];
  },
  async headers() {
    // Uploaded files are shown as pictures or video only; any script inside them is blocked.
    const uploads = [{ key: "Content-Security-Policy", value: "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; media-src 'self'; sandbox" }];
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "base-uri 'self'",
              "object-src 'none'",
              "frame-ancestors 'self'",
              "form-action 'self'",
              "img-src 'self' data: blob: https:",
              "media-src 'self' blob: https:",
              "font-src 'self' data: https:",
              "connect-src 'self' https: ws: wss:",
              "style-src 'self' 'unsafe-inline' https:",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https:",
              "frame-src 'self' https:",
            ].join("; "),
          },
        ],
      },
      { source: "/api/media/:path*", headers: uploads },
      { source: "/uploads/:path*", headers: uploads },
    ];
  },
};

export default nextConfig;
