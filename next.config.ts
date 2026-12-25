import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  /**
   * Next.js 16 defaults this project to Cache Components + Partial Prefetching.
   * Static prerendering of `/en` and `/ar` is provided by `generateStaticParams`
   * in `src/app/[locale]/layout.tsx`.
   */
  cacheComponents: true,
  partialPrefetching: true,
  /**
   * Same-origin API for the browser: the admin UI (and any future client
   * code) calls `/api/v1/*`, which is forwarded to the FastAPI backend.
   * Production nginx may serve `/api/v1/*` directly instead — the rewrite
   * remains a working fallback, so client code never changes per environment.
   */
  async rewrites() {
    const fastapi = process.env.FASTAPI_URL ?? "http://127.0.0.1:8000";
    return [
      {
        source: "/api/v1/:path*",
        destination: `${fastapi}/api/v1/:path*`,
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// Resolves `src/i18n/request.ts` as the next-intl request configuration.
const withNextIntl = createNextIntlPlugin();

export default withNextIntl(nextConfig);
