import { getLocale, getTranslations } from "next-intl/server";

import { Container } from "@/components/layout/Container";
import { Button } from "@/components/ui/Button";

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
    <section data-tone="dark" className="flex min-h-[80svh] flex-col justify-center bg-ink-950 pt-32 pb-20 text-paper">
      <Container>
        <p className="text-small font-semibold text-gold-400">{t("code")}</p>
        <h1 className="mt-4 font-display text-h1 font-normal tracking-display">{t("title")}</h1>
        <p className="mt-6 max-w-[36rem] text-lead text-pretty text-paper/80">{t("message")}</p>
        <Button href="/" variant="solid" className="mt-10">
          {t("homeLink")}
        </Button>
      </Container>
    </section>
  );
}
