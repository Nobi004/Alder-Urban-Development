import { getLocale, getTranslations } from "next-intl/server";

import { Container } from "@/components/layout/Container";
import { Link } from "@/i18n/navigation";

/**
 * Localized 404, rendered inside `app/[locale]/layout.tsx` so it keeps the
 * site chrome (header, footer, direction, type) instead of the framework's
 * default English page. `not-found.tsx` receives no props, so the locale
 * comes from the next-intl request config; English is the last resort.
 *
 * Reached via `app/[locale]/[...rest]/page.tsx`, which throws `notFound()`
 * for any path under a locale that no route matches.
 */
export default async function NotFound() {
  let locale = "en";
  try {
    const resolved = await getLocale();
    if (resolved) locale = resolved;
  } catch {
    // Request config could not resolve a locale — render the EN copy.
  }

  const t = await getTranslations({ locale, namespace: "NotFound" });

  return (
    <section className="flex min-h-[55vh] flex-col justify-center bg-ink-950 py-24 md:py-32">
      <Container>
        <p className="font-display text-sm font-medium tracking-[0.3em] text-gold-400">
          {t("code")}
        </p>
        <h1 className="mt-6 font-display text-[clamp(2rem,5vw,4rem)] leading-[1.06] font-light tracking-display text-paper rtl:leading-[1.3]">
          {t("title")}
        </h1>
        <p className="mt-6 max-w-xl text-[1.05rem] leading-relaxed text-paper/70 md:text-lg">
          {t("message")}
        </p>
        <Link
          href="/"
          className="mt-10 inline-block border border-gold-400/70 px-6 py-3 text-sm tracking-[0.18em] text-gold-400 uppercase transition-colors duration-fast ease-out-expo hover:border-gold-400 hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-600 rtl:tracking-normal"
        >
          {t("homeLink")}
        </Link>
      </Container>
    </section>
  );
}
