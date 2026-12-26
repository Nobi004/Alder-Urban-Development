import { NewsPrint } from "@/components/sections/NewsPress";
import { Picture } from "@/components/ui/Picture";
import { Link } from "@/i18n/navigation";
import type { Article } from "@/lib/content";
import { cn } from "@/lib/utils/cn";

interface StoryCardProps {
  article: Article;
  /** `large` leads a list, `side` has its picture beside the text, `card` above it. */
  layout: "large" | "side" | "card";
  /** Its level depends on the headline above the list. */
  heading?: "h2" | "h3";
}

const SIZES = {
  large: "(min-width: 64rem) 44rem, 100vw",
  side: "(min-width: 64rem) 16rem, (min-width: 40rem) 50vw, 100vw",
  card: "(min-width: 64rem) 25rem, (min-width: 40rem) 50vw, 100vw",
} as const;

/** One article in a list. Its picture and title lead to it. Lives inside `NewsPress`. */
export function StoryCard({ article, layout, heading: Heading = "h3" }: StoryCardProps) {
  const large = layout === "large";
  const side = layout === "side";
  // The title is the link for the keyboard and for screen readers; the picture
  // leads to the same page.
  const href = `/news/${encodeURIComponent(article.slug)}`;

  return (
    <article
      data-story
      className={cn("group/story", side && "grid gap-5 sm:grid-cols-2 sm:gap-6")}
    >
      {article.image && (
        <Link href={href} tabIndex={-1} aria-hidden="true" className="block self-start">
          <NewsPrint>
            <Picture
              src={article.image}
              alt=""
              sizes={SIZES[layout]}
              className={side ? "aspect-3/2 sm:aspect-4/3" : "aspect-3/2"}
            />
          </NewsPrint>
        </Link>
      )}
      <div className={cn(large && "mt-6 max-w-[38rem]", layout === "card" && "mt-5")}>
        {article.published && (
          <p className="flex items-center gap-3 text-label font-medium text-accent">
            <span
              data-tick
              aria-hidden="true"
              className="h-0.5 w-8 shrink-0 origin-left bg-gold-500 rtl:origin-right"
            />
            <time data-slide dateTime={article.published}>
              {article.date}
            </time>
          </p>
        )}
        <Heading
          data-slide
          className={cn(
            "mt-2 text-balance wrap-break-word",
            large ? "font-display text-h3" : "text-body font-semibold",
          )}
        >
          <Link
            href={href}
            className="inline-block py-0.5 decoration-accent decoration-1 underline-offset-4 group-hover/story:underline"
          >
            {article.title}
          </Link>
        </Heading>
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
  );
}
