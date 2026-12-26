import { getTranslations } from "next-intl/server";

import { Container } from "@/components/layout/Container";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import { Button } from "@/components/ui/Button";
import { getLegal } from "@/lib/content";
import { PageBand } from "./PageBand";
import { Prose } from "./Prose";

/** Privacy or terms: the published text, or a draft that says it is one. */
export async function LegalPage({ page, locale }: { page: "privacy" | "terms"; locale: string }) {
  const [t, text] = await Promise.all([
    getTranslations({ locale, namespace: "Pages.legal" }),
    getLegal(page, locale),
  ]);
  const title = text?.title || t(`${page}Title`);

  return (
    <article data-tone="light" aria-labelledby="legal-title" className="bg-surface text-fg">
      <PageBand id="legal-title" title={title} breadcrumb={<Breadcrumbs items={[{ label: title }]} />}>
        {text?.updated && (
          <p className="mt-6 text-small text-paper/80">{t("updated", { date: text.updated })}</p>
        )}
      </PageBand>
      <Container className="py-16 md:py-24">
        {text?.draft && (
          <p className="mb-10 max-w-[42rem] border-s-2 border-gold-500 bg-fg/5 px-5 py-4 text-body font-medium">
            {t("draft")}
          </p>
        )}
        {text ? (
          <Prose blocks={text.body} />
        ) : (
          <>
            <p className="max-w-[34rem] text-lead">{t("empty")}</p>
            <Button href="/contact" className="mt-8">
              {t("write")}
            </Button>
          </>
        )}
      </Container>
    </article>
  );
}
