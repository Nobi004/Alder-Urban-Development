import * as rootParams from "next/root-params";
import { notFound } from "next/navigation";
import { getRequestConfig } from "next-intl/server";
import { hasLocale } from "next-intl";
import { routing } from "./routing";

/**
 * Request-scoped configuration for next-intl.
 *
 * The `locale` root parameter is read via `next/root-params` (stable in
 * Next.js 16.3+), which is what allows `/en` and `/ar` to be fully
 * prerendered instead of rendered per request.
 */
export default getRequestConfig(async ({ locale }) => {
  if (!locale || !hasLocale(routing.locales, locale)) {
    const paramValue = await rootParams.locale();
    if (hasLocale(routing.locales, paramValue)) {
      locale = paramValue;
    } else {
      notFound();
    }
  }

  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
