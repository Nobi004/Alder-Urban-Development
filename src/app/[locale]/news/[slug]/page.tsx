import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";

import { Container } from "@/components/layout/Container";
import { Section } from "@/components/layout/Section";
import { Reveal } from "@/components/motion/Reveal";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import { PageBand } from "@/components/pages/PageBand";
import { Prose } from "@/components/pages/Prose";
import { StoryCard } from "@/components/pages/StoryCard";
import { NewsPress } from "@/components/sections/NewsPress";
import { Button } from "@/components/ui/Button";
import { Picture } from "@/components/ui/Picture";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { routing } from "@/i18n/routing";
import { getNews } from "@/lib/content";
import { createMetadata } from "@/lib/seo/metadata";
import { decodeSegment } from "@/lib/utils/decodeSegment";

export const instant = false;

type Props = PageProps<"/[locale]/news/[slug]">;

const MORE = 3;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const article = (await getNews(locale)).find((item) => item.slug === decodeSegment(slug));
  if (!article) return {};
  return createMetadata(locale, {
    path: `/news/${encodeURIComponent(article.slug)}`,
    title: article.title,
    description: article.excerpt,
    image: article.image,
  });
}

/** One article, and the way to the next ones. */
export default async function ArticlePage({ params }: Props) {
  const { locale, slug } = await params;
  const [t, actions, articles] = await Promise.all([
    getTranslations({ locale, namespace: "Pages.news" }),
    getTranslations({ locale, namespace: "Actions" }),
    getNews(locale),
  ]);
  const article = articles.find((item) => item.slug === decodeSegment(slug));
  if (!article) notFound();
  const others = articles.filter((item) => item !== article).slice(0, MORE);

  return (
    <Reveal>
      <article data-tone="light" aria-labelledby="article-title" className="bg-surface text-fg">
        <PageBand
          id="article-title"
          title={article.title}
          breadcrumb={
            <Breadcrumbs items={[{ label: t("title"), href: "/news" }, { label: article.title }]} />
          }
          className={article.image ? "pb-40 md:pb-64" : undefined}
        >
          {article.published && (
            <p className="mt-6 text-small text-paper/80">
              <time dateTime={article.published}>{article.date}</time>
            </p>
          )}
        </PageBand>
        <Container className="pb-20 md:pb-32">
          {article.image && (
            <Picture
              src={article.image}
              alt=""
              sizes="(min-width: 80rem) 72rem, 100vw"
              className="-mt-28 aspect-3/2 md:-mt-52 md:aspect-video"
            />
          )}
          <Prose blocks={article.body} className="mx-auto mt-12 text-lead md:mt-16" />
          <div className="mx-auto mt-12 max-w-[42rem]">
            <Button href="/news">{actions("allNews")}</Button>
          </div>
        </Container>
      </article>

      {others.length > 0 && (
        <Section id="article-more" labelledBy="article-more-title" tone="sand">
          <Container>
            <SectionHeader id="article-more-title" lines={[t("more")]} />
            <NewsPress>
              <ul className="mt-10 grid gap-12 sm:grid-cols-2 md:mt-14 lg:grid-cols-3">
                {others.map((item) => (
                  <li key={item.id}>
                    <StoryCard article={item} layout="card" />
                  </li>
                ))}
              </ul>
            </NewsPress>
          </Container>
        </Section>
      )}
    </Reveal>
  );
}
