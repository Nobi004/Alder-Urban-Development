import { getTranslations } from "next-intl/server";

/** First focusable element on the page — required for keyboard users. */
export async function SkipLink() {
  const t = await getTranslations("A11y");

  return (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:start-4 focus:z-100 focus:rounded-full focus:bg-ink-950 focus:px-6 focus:py-3 focus:text-sm focus:tracking-wide focus:text-paper"
    >
      {t("skipToContent")}
    </a>
  );
}
