import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Identifix CSV imports (C.csv is ~3 MB) exceed the 1 MB default for
  // server-action bodies. 20 MB gives headroom for larger shop exports.
  experimental: {
    serverActions: {
      bodySizeLimit: "20mb",
    },
  },
  // Baseline security headers. Referrer-Policy keeps customer portal tokens
  // (/p/, /e/, /b/ ...) from leaking to other sites through the Referer header.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(self), microphone=(self), geolocation=(), payment=(self)",
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      { source: "/routines", destination: "/goals/routines", permanent: false },
      {
        source: "/routines/:id",
        destination: "/goals/routines/:id",
        permanent: false,
      },
      { source: "/review", destination: "/reports/review", permanent: false },
    ];
  },
};

export default nextConfig;
