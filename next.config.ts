import type { NextConfig } from "next";
import { cmsImageHost, cmsImagePath } from "./lib/cms-images";

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: process.cwd(),
  outputFileTracingExcludes: { "/*": ["./.local-data/**/*"] },
  turbopack: { root: process.cwd() },
  poweredByHeader: false,
  images: {
    // Article photos are phone originals of about 1 MB each; an upload never changes.
    remotePatterns: cmsImageHost
      ? [{ protocol: "https", hostname: cmsImageHost, pathname: cmsImagePath }]
      : [],
    minimumCacheTTL: 2678400,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
