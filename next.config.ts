import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
  /**
   * Next.js 16 defaults this project to Cache Components + Partial Prefetching.
   * Static prerendering of `/en` and `/ar` is provided by `generateStaticParams`
   * in `src/app/[locale]/layout.tsx`.
   */
  cacheComponents: true,
  partialPrefetching: true,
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
