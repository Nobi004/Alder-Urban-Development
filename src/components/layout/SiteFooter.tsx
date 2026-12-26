/*
 * Cached so the footer can read `new Date()` for the copyright year during
 * prerendering: Cache Components rejects unstable values in a plain render. The
 * contact details have a shorter life and shorten this cache with it.
 */
"use cache";

import type { ReactNode } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { Container } from "./Container";
import { FooterReveal } from "./FooterReveal";
import { LocaleSwitcher } from "@/components/navigation/LocaleSwitcher";
import { ContactList } from "@/components/ui/ContactList";
import { LogoMark } from "@/components/ui/LogoMark";
import { Link } from "@/i18n/navigation";
import { companyNav, legalNav, sectorNav, siteConfig, type NavItem } from "@/lib/config/site";
import { DEMO_CONTENT, getContact } from "@/lib/content";

export async function SiteFooter() {
  const [t, nav, a11y, demo, contactT, locale] = await Promise.all([
    getTranslations("Footer"),
    getTranslations("Nav"),
    getTranslations("A11y"),
    getTranslations("Demo"),
    getTranslations("Home.contact"),
    getLocale(),
  ]);
  const contact = await getContact(locale);
  const year = new Date().getFullYear();

  const links = (items: readonly NavItem[]) => (
    <ul className="grid gap-1">
      {items.map((item) => (
        <li key={item.section}>
          <Link
            href={item.href}
            className="inline-block py-1 text-paper/85 transition-colors duration-fast hover:text-gold-400"
          >
            {nav(item.labelKey)}
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <footer data-tone="dark" className="border-t border-line bg-surface text-fg">
      <FooterReveal wordmark={siteConfig.shortName}>
        <Container className="py-16 text-small md:py-20">
          <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
            <div className="lg:col-span-4">
              <LogoMark className="h-16 md:h-18" />
              <p className="mt-5 max-w-[18rem] text-body text-muted">{t("tagline")}</p>
            </div>
            <nav
              aria-label={a11y("footerNavigation")}
              className="grid grid-cols-2 gap-8 lg:col-span-5"
            >
              <div><Column title={t("sectors")}>{links(sectorNav)}</Column></div>
              <div><Column title={t("company")}>{links(companyNav)}</Column></div>
            </nav>
            {Object.values(contact).some(Boolean) && (
              <div className="lg:col-span-3">
                <Column title={t("contact")}>
                  <ContactList
                    contact={contact}
                    labels={{
                      address: contactT("address"),
                      phone: contactT("phone"),
                      email: contactT("email"),
                      hours: contactT("hours"),
                      map: contactT("map"),
                    }}
                    className="grid gap-4"
                  />
                </Column>
              </div>
            )}
          </div>

          <div className="mt-14 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-t border-line pt-6 text-label text-muted">
            <p>{t("rights", { year })}</p>
            <nav aria-label={t("legal")}>
              <ul className="flex flex-wrap gap-x-6 gap-y-2">
                {legalNav.map(({ href, labelKey }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      className="inline-block py-1 transition-colors duration-fast hover:text-gold-400"
                    >
                      {t(labelKey)}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            {DEMO_CONTENT && <p>{demo("note")}</p>}
            <LocaleSwitcher label={a11y("localeSwitcherLabel")} className="text-fg" />
          </div>
        </Container>
      </FooterReveal>
    </footer>
  );
}

function Column({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <h2 className="mb-4 text-label font-semibold text-accent">{title}</h2>
      {children}
    </>
  );
}
