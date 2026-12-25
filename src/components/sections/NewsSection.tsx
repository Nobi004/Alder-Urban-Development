import { getLocale, getTranslations } from "next-intl/server";

import { Container } from "@/components/layout/Container";
import { Section } from "@/components/layout/Section";
import { Reveal } from "@/components/motion/Reveal";
import { Picture } from "@/components/ui/Picture";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { getNews } from "@/lib/content";
import { cn } from "@/lib/utils/cn";

const SHOWN = 3;

/** The latest articles: the newest one large. Nothing when there are none. */
export async function NewsSection() {
  const [t, articles] = await Promise.all([
    getTranslations("Home.news"),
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
          />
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
                  <article className={cn(!large && "grid gap-5 sm:grid-cols-2 sm:gap-6")}>
                    {article.image && (
                      <Picture
                        src={article.image}
                        alt=""
                        sizes={
                          large
                            ? "(min-width: 64rem) 44rem, 100vw"
                            : "(min-width: 64rem) 16rem, (min-width: 40rem) 50vw, 100vw"
                        }
                        className={large ? "aspect-3/2" : "aspect-3/2 sm:aspect-4/3"}
                      />
                    )}
                    <div className={cn(large && "mt-6 max-w-[38rem]")}>
                      {article.published && (
                        <time
                          dateTime={article.published}
                          className="text-label font-medium text-accent"
                        >
                          {article.date}
                        </time>
                      )}
                      <h3
                        className={cn(
                          "mt-2 text-balance wrap-break-word",
                          large ? "font-display text-h3" : "text-body font-semibold",
                        )}
                      >
                        {article.title}
                      </h3>
                      <p
                        className={cn(
                          "mt-3 text-pretty text-muted",
                          large ? "text-body" : "line-clamp-3 text-small",
                        )}
                      >
                        {article.excerpt}
                      </p>
                    </div>
                  </article>
                </li>
              );
            })}
          </ul>
        </Container>
      </Section>
    </Reveal>
  );
}
