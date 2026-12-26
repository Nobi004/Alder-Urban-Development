import { getLocale, getTranslations } from "next-intl/server";

import { Container } from "@/components/layout/Container";
import { Section } from "@/components/layout/Section";
import { LineReveal } from "@/components/motion/LineReveal";
import { Reveal } from "@/components/motion/Reveal";
import { Button } from "@/components/ui/Button";
import { ContactList } from "@/components/ui/ContactList";
import { Picture } from "@/components/ui/Picture";
import { getContact } from "@/lib/content";

/** The closing invitation, with every way to reach the company. */
export async function ContactSection() {
  const [t, contact] = await Promise.all([
    getTranslations("Home.contact"),
    getLocale().then(getContact),
  ]);

  return (
    <Reveal>
      <Section
        id="contact"
        labelledBy="contact-title"
        tone="dark"
        className="overflow-hidden md:py-40"
      >
        <Picture
          src="/media/footage/still-dusk.jpg"
          alt=""
          sizes="100vw"
          className="absolute inset-0 print:hidden"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-linear-to-r from-ink-950/85 via-ink-950/50 to-ink-950/10 rtl:bg-linear-to-l"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-linear-to-t from-ink-950 via-ink-950/25 to-ink-950/40"
        />
        <Container className="relative">
          <LineReveal
            as="h2"
            id="contact-title"
            lines={[t("headlineLine1"), t("headlineLine2")]}
            className="font-display text-display font-normal tracking-display"
          />
          <div className="mt-10 grid gap-12 md:mt-14 lg:grid-cols-12 lg:gap-12">
            <div className="max-w-[32rem] lg:col-span-5">
              <p className="text-lead text-pretty">{t("body")}</p>
              {contact.email && (
                <Button href={`mailto:${contact.email}`} variant="solid" className="mt-8">
                  {t("write")}
                </Button>
              )}
            </div>
            <ContactList
              contact={contact}
              labels={{
                address: t("address"),
                phone: t("phone"),
                email: t("email"),
                hours: t("hours"),
                map: t("map"),
              }}
              className="grid content-start gap-x-10 gap-y-7 text-body sm:grid-cols-2 lg:col-span-7"
            />
          </div>
        </Container>
      </Section>
    </Reveal>
  );
}
