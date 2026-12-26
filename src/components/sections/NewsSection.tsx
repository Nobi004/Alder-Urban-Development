import { getLocale, getTranslations } from "next-intl/server";

import { Container } from "@/components/layout/Container";
import { Section } from "@/components/layout/Section";
import { Reveal } from "@/components/motion/Reveal";
import { StoryCard } from "@/components/pages/StoryCard";
import { Button } from "@/components/ui/Button";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { getNews } from "@/lib/content";
import { NewsPress } from "./NewsPress";

const SHOWN = 3;

/** The latest articles: the newest one large. Nothing when there are none. */
export async function NewsSection() {
  const [t, actions, articles] = await Promise.all([
    getTranslations("Home.news"),
    getTranslations("Actions"),
    getLocale().then(getNews),
  ]);
  if (articles.length === 0) return null;
  const shown = articles.slice(0, SHOWN);

  return (
    <Reveal>
      <Section id="news" labelledBy="news-title" tone="light">
        <Container>
          <SectionHeader
            id="news-title"
            lines={[t("headlineLine1"), t("headlineLine2")]}
            body={t("body")}
            action={<Button href="/news">{actions("allNews")}</Button>}
          />
          <NewsPress>
            <ul className="mt-12 grid gap-12 md:mt-16 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-x-12 lg:gap-y-10">
              {shown.map((article, index) => {
                const large = index === 0;
                return (
                  <li
                    key={article.id}
                    className={
                      large && shown.length > 1 ? "lg:col-span-7 lg:row-span-2" : "lg:col-span-5"
                    }
                  >
                    <StoryCard article={article} layout={large ? "large" : "side"} />
                  </li>
                );
              })}
            </ul>
          </NewsPress>
        </Container>
      </Section>
    </Reveal>
  );
}
