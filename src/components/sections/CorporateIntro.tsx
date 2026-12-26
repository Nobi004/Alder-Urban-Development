import { getLocale, getTranslations } from "next-intl/server";

import type { IntroContent } from "@/lib/api/content";
import { Container } from "@/components/layout/Container";
import { Section } from "@/components/layout/Section";
import { LineReveal } from "@/components/motion/LineReveal";
import { ReadingLight } from "@/components/motion/ReadingLight";
import { Reveal } from "@/components/motion/Reveal";
import { Button } from "@/components/ui/Button";
import { Stat } from "@/components/ui/Stat";
import { sectorNav, sectorPath, sectorShots } from "@/lib/config/site";
import { getFigures } from "@/lib/content";
import { SectorCards } from "./SectorCards";

/** Who Alder is, a way into each sector, and the group in figures. */
export async function CorporateIntro({ intro }: { intro: IntroContent | null }) {
  const [t, nav, actions, locale] = await Promise.all([
    getTranslations("Home"),
    getTranslations("Nav"),
    getTranslations("Actions"),
    getLocale(),
  ]);
  const headline = intro?.headlineLines.filter(Boolean) ?? [];
  const figures = getFigures(locale);

  return (
    <Reveal>
      <Section id="intro" labelledBy="intro-title" tone="light">
        <Container>
          <div className="grid gap-10 md:grid-cols-12 md:gap-8 lg:gap-12">
            <div className="md:col-span-7">
              <p className="text-small font-semibold text-accent">
                {intro?.label || t("intro.label")}
              </p>
              <LineReveal
                as="h2"
                id="intro-title"
                lines={
                  headline.length > 0
                    ? headline
                    : [t("intro.headlineLine1"), t("intro.headlineLine2")]
                }
                className="mt-5 font-display text-h1 font-normal tracking-display"
              />
            </div>
            <div className="max-w-[34rem] self-end md:col-span-5">
              <ReadingLight text={intro?.lead || t("intro.lead")} className="text-lead" />
              <ReadingLight
                text={intro?.body || t("intro.body")}
                className="mt-5 text-body text-muted"
              />
              <Button href="/about" className="mt-7">
                {actions("moreAbout")}
              </Button>
            </div>
          </div>

          <div id="sectors" className="mt-16 scroll-mt-28 md:mt-24">
            <h3 className="sr-only">{intro?.indexLabel || t("intro.indexLabel")}</h3>
            <SectorCards
              cards={sectorNav.map((item) => ({
                id: item.section,
                href: sectorPath(item.section),
                label: nav(item.labelKey),
                ...sectorShots[item.section],
              }))}
            />
          </div>

          {figures.length > 0 && (
            <div className="mt-16 md:mt-28">
              <h3 className="sr-only">{t("figures.title")}</h3>
              <dl className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
                {figures.map((figure) => (
                  <Stat key={figure.id} value={figure.value} label={figure.label} />
                ))}
              </dl>
            </div>
          )}
        </Container>
      </Section>
    </Reveal>
  );
}
