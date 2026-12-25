/*
 * Cached so the footer can read `new Date()` for the copyright year during
 * prerendering — Cache Components rejects unstable values in a plain render.
 */
"use cache";

import { getTranslations } from "next-intl/server";
import { Container } from "./Container";
import { FooterReveal } from "./FooterReveal";
import { LogoMark } from "@/components/ui/LogoMark";
import { DesktopNav } from "@/components/navigation/DesktopNav";
import { LocaleSwitcher } from "@/components/navigation/LocaleSwitcher";
import { siteConfig } from "@/lib/config/site";

/**
 * Premium footer: wordmark, primary navigation, language switch and the
 * legal line. No address, phone number or e-mail is shown because none has
 * been supplied — that data belongs to the contact milestone.
 */
export async function SiteFooter() {
  const t = await getTranslations("A11y");
  const footerT = await getTranslations("Footer");
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-white/10 bg-ink-950 text-paper">
      <FooterReveal wordmark={siteConfig.shortName}>
        <Container className="py-16 md:py-20">
          <div className="flex flex-col gap-12 md:flex-row md:items-start md:justify-between">
            <div className="flex flex-col items-start gap-5">
              <LogoMark className="h-16 md:h-[4.5rem]" />
              <p className="max-w-xs text-sm leading-relaxed text-ink-300">
                {footerT("sectors")}
              </p>
            </div>

            <nav aria-label={t("footerNavigation")}>
              <DesktopNav className="flex-col items-start gap-4" />
            </nav>

            <LocaleSwitcher label={t("localeSwitcherLabel")} />
          </div>

          <p className="mt-14 border-t border-paper/10 pt-8 text-xs tracking-wide rtl:tracking-normal text-ink-300">
            {footerT("rights", { year })}
          </p>
        </Container>
      </FooterReveal>
    </footer>
  );
}
