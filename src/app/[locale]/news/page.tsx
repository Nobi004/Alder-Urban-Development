import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { Container } from "@/components/layout/Container";
import { Section } from "@/components/layout/Section";
import { Reveal } from "@/components/motion/Reveal";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import { StoryCard } from "@/components/pages/StoryCard";
import { NewsPress } from "@/components/sections/NewsPress";
import { SectorHero } from "@/components/sectors/SectorHero";
import { pageOpenings } from "@/lib/config/site";
import { getNews } from "@/lib/content";
import { createCompanyMetadata } from "@/lib/seo/metadata";
import { cn } from "@/lib/utils/cn";

export const instant = false;

type Props = PageProps<"/[locale]/news">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return createCompanyMetadata((await params).locale, "news");
}

/** Every article, newest first. The newest is large, with two beside it. */
export default async function NewsPage({ params }: Props) {
  const { locale } = await params;
  const [t, articles] = await Promise.all([
    getTranslations({ locale, namespace: "Pages.news" }),
    getNews(locale),
  ]);
  const top = articles.slice(0, 3);
  const older = articles.slice(3);

  return (
    <>
      <SectorHero
        short
        id="newsroom-title"
        title={t("title")}
        statement={t("statement")}
        opening={pageOpenings.news}
        breadcrumb={<Breadcrumbs items={[{ label: t("title") }]} />}
      />
      <Reveal>
        <Section id="newsroom-list" labelledBy="newsroom-list-title" tone="light">
          <Container>
            <h2
              id="newsroom-list-title"
              className="font-display text-h2 font-normal tracking-display"
            >
              {t("latest")}
            </h2>
            {articles.length === 0 ? (
              <p className="mt-6 max-w-[34rem] text-lead">{t("empty")}</p>
            ) : (
              <NewsPress>
                <ul className="mt-10 grid gap-12 md:mt-14 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-x-12 lg:gap-y-10">
                  {top.map((article, index) => (
                    <li
                      key={article.id}
                      className={cn(
                        index === 0 && top.length > 1
                          ? "lg:col-span-7 lg:row-span-2"
                          : "lg:col-span-5",
                      )}
                    >
                      <StoryCard article={article} layout={index === 0 ? "large" : "side"} />
                    </li>
                  ))}
                </ul>
                {older.length > 0 && (
                  <ul className="mt-14 grid gap-12 border-t border-line pt-14 sm:grid-cols-2 lg:grid-cols-3">
                    {older.map((article) => (
                      <li key={article.id}>
                        <StoryCard article={article} layout="card" />
                      </li>
                    ))}
                  </ul>
                )}
              </NewsPress>
            )}
          </Container>
        </Section>
      </Reveal>
    </>
  );
}
