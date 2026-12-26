import type { ComponentProps } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

interface Crumb {
  label: string;
  /** Left out for the page itself. */
  href?: ComponentProps<typeof Link>["href"];
}

/** The way back, from the homepage to this page. For dark backgrounds. */
export function Breadcrumbs({ items }: { items: readonly Crumb[] }) {
  const t = useTranslations();
  const all: Crumb[] = [{ label: t("Nav.home"), href: "/" }, ...items];

  return (
    <nav aria-label={t("SectorPages.common.breadcrumb")}>
      <ol className="flex flex-wrap items-center gap-x-2.5 text-small text-paper/80 [&>li+li]:before:me-2.5 [&>li+li]:before:text-gold-400 [&>li+li]:before:content-['/']">
        {all.map(({ label, href }) => (
          <li key={label} aria-current={href ? undefined : "page"}>
            {href ? (
              <Link href={href} className="inline-block py-1 hover:text-gold-400">
                {label}
              </Link>
            ) : (
              label
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
