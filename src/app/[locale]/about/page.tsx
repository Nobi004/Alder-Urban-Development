import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { Container } from "@/components/layout/Container";
import { Section } from "@/components/layout/Section";
import { LineReveal } from "@/components/motion/LineReveal";
import { ReadingLight } from "@/components/motion/ReadingLight";
import { Reveal } from "@/components/motion/Reveal";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import { GroupChart } from "@/components/pages/GroupChart";
import { ValueRows } from "@/components/pages/ValueRows";
import { NextSector } from "@/components/sectors/NextSector";
import { SectorHero } from "@/components/sectors/SectorHero";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Stat } from "@/components/ui/Stat";
import type { IntroContent } from "@/lib/api/content";
import { getContentPage } from "@/lib/api/pageResolver";
import { pageOpenings, sectorNav } from "@/lib/config/site";
import { DEMO_CONTENT, getFigures } from "@/lib/content";
import { createCompanyMetadata } from "@/lib/seo/metadata";

// Shows published content, which is read on every visit, as on the homepage.
export const instant = false;

type Props = PageProps<"/[locale]/about">;

interface Point {
  title: string;
  text: string;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return createCompanyMetadata((await params).locale, "about");
}

/**
 * Who Alder is. Story, vision, values and leadership are sample texts: without
 * demo content the page keeps the published introduction and the three sectors.
 * Leadership names roles only, never people.
 */
export default async function AboutPage({ params }: Props) {
  const { locale } = await params;
  const [t, home, nav] = await Promise.all([
    getTranslations({ locale, namespace: "Pages.about" }),
    getTranslations({ locale, namespace: "Home.intro" }),
    getTranslations({ locale, namespace: "Nav" }),
  ]);
  const figures = getFigures(locale);

  let intro: IntroContent | null = null;
  if (!DEMO_CONTENT) {
    try {
      intro = (await getContentPage(locale)).intro;
    } catch {
      // The backend is off: the texts from the messages stand in.
    }
  }
  const published = intro?.headlineLines.filter(Boolean) ?? [];
  const story = DEMO_CONTENT
    ? { lines: [t("storyLine1"), t("storyLine2")], texts: t.raw("story") as string[] }
    : {
        lines: published.length > 0 ? published : [home("headlineLine1"), home("headlineLine2")],
        texts: [intro?.lead || home("lead"), intro?.body || home("body")],
      };

  return (
    <>
      <SectorHero
        id="about-title"
        title={t("title")}
        statement={t("statement")}
        opening={pageOpenings.about}
        breadcrumb={<Breadcrumbs items={[{ label: t("title") }]} />}
      />

      <Reveal>
        <Section id="about-story" labelledBy="about-story-title" tone="light">
          <Container>
            <div className="grid gap-10 md:grid-cols-12 md:gap-8 lg:gap-12">
              <LineReveal
                as="h2"
                id="about-story-title"
                lines={story.lines}
                className="font-display text-h1 font-normal tracking-display md:col-span-6"
              />
              <div className="max-w-[36rem] md:col-span-6 md:pt-3">
                {story.texts.map((text, index) => (
                  <ReadingLight
                    key={text}
                    text={text}
                    className={index === 0 ? "text-lead" : "mt-6 text-body text-muted"}
                  />
                ))}
              </div>
            </div>
            {figures.length > 0 && (
              <dl className="mt-16 grid grid-cols-2 gap-x-6 gap-y-10 md:mt-28 lg:grid-cols-4">
                {figures.map((figure) => (
                  <Stat key={figure.id} value={figure.value} label={figure.label} />
                ))}
              </dl>
            )}
          </Container>
        </Section>

        {DEMO_CONTENT && (
          <>
            <Section id="about-purpose" labelledBy="about-vision-title" tone="dark">
              <Container>
                <div className="grid gap-16 md:gap-28">
                  {(["vision", "mission"] as const).map((key) => (
                    <div key={key} className="grid gap-5 md:grid-cols-12 md:gap-8">
                      <h2
                        id={`about-${key}-title`}
                        className="text-small font-semibold text-accent md:col-span-3 md:pt-3"
                      >
                        {t(`${key}Title`)}
                      </h2>
                      <ReadingLight
                        text={t(key)}
                        className="font-display text-h2 tracking-display md:col-span-9"
                      />
                    </div>
                  ))}
                </div>
              </Container>
            </Section>

            <Section id="about-values" labelledBy="about-values-title" tone="sand">
              <Container>
                <SectionHeader
                  id="about-values-title"
                  lines={[t("valuesLine1"), t("valuesLine2")]}
                />
                <ValueRows rows={t.raw("values") as Point[]} />
              </Container>
            </Section>
          </>
        )}

        <Section id="about-group" labelledBy="about-group-title" tone="dark">
          <Container>
            <SectionHeader
              id="about-group-title"
              lines={[t("groupLine1"), t("groupLine2")]}
              body={DEMO_CONTENT ? t("groupBody") : undefined}
            />
            <GroupChart
              name={t("groupName")}
              businesses={sectorNav.map(({ labelKey, href }) => ({ label: nav(labelKey), href }))}
              shared={
                DEMO_CONTENT
                  ? { title: t("sharedTitle"), items: t.raw("shared") as string[] }
                  : undefined
              }
            />
          </Container>
        </Section>

        {DEMO_CONTENT && (
          <Section id="about-leadership" labelledBy="about-leadership-title" tone="light">
            <Container>
              <SectionHeader
                id="about-leadership-title"
                lines={[t("leadersLine1"), t("leadersLine2")]}
                body={t("leadersBody")}
              />
              <ul className="mt-14 grid gap-x-12 md:mt-20 md:grid-cols-2">
                {(t.raw("leaders") as Point[]).map(({ title, text }, index) => (
                  <li
                    key={title}
                    className={
                      index === 0
                        ? "border-t border-line py-7 md:col-span-2 md:py-9"
                        : "border-t border-line py-7"
                    }
                  >
                    <h3
                      className={
                        index === 0 ? "font-display text-h2 tracking-display" : "font-display text-h3"
                      }
                    >
                      {title}
                    </h3>
                    <p className="mt-2 text-body text-pretty text-muted">{text}</p>
                  </li>
                ))}
              </ul>
            </Container>
          </Section>
        )}
      </Reveal>

      <NextSector
        href="/careers"
        label={t("nextLabel")}
        name={nav("careers")}
        picture={pageOpenings.careers.wide.poster}
      />
    </>
  );
}
