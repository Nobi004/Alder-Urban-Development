import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { Container } from "@/components/layout/Container";
import { Section } from "@/components/layout/Section";
import { Reveal } from "@/components/motion/Reveal";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import { AreaSketch } from "@/components/pages/AreaSketch";
import { NextSector } from "@/components/sectors/NextSector";
import { SectorHero } from "@/components/sectors/SectorHero";
import { Button } from "@/components/ui/Button";
import { ContactList } from "@/components/ui/ContactList";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { pageOpenings } from "@/lib/config/site";
import { DEMO_CONTENT, getContact } from "@/lib/content";
import { createCompanyMetadata } from "@/lib/seo/metadata";
import { cn } from "@/lib/utils/cn";

export const instant = false;

type Props = PageProps<"/[locale]/contact">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return createCompanyMetadata((await params).locale, "contact");
}

/** Every way to reach the company. There is no form: it needs a backend. */
export default async function ContactPage({ params }: Props) {
  const { locale } = await params;
  const [t, labels, nav, contact] = await Promise.all([
    getTranslations({ locale, namespace: "Pages.contact" }),
    getTranslations({ locale, namespace: "Home.contact" }),
    getTranslations({ locale, namespace: "Nav" }),
    getContact(locale),
  ]);
  const topics = t.raw("topics") as { title: string; text: string }[];
  const reachable = Object.values(contact).some(Boolean);
  const sketch = DEMO_CONTENT && !contact.mapUrl;

  return (
    <>
      <SectorHero
        short
        id="reach-title"
        title={t("title")}
        statement={t("statement")}
        opening={pageOpenings.contact}
        breadcrumb={<Breadcrumbs items={[{ label: t("title") }]} />}
        actions={
          contact.email && (
            <Button href={`mailto:${contact.email}`} variant="solid">
              {labels("write")}
            </Button>
          )
        }
      />

      <Reveal>
        {reachable && (
          <Section id="reach-details" labelledBy="reach-details-title" tone="light">
            <Container>
              <div className="grid gap-12 lg:grid-cols-12 lg:items-center lg:gap-16">
                <div className={cn(sketch ? "lg:col-span-6" : "lg:col-span-12")}>
                  <SectionHeader
                    id="reach-details-title"
                    layout="stack"
                    lines={[t("detailsLine1"), t("detailsLine2")]}
                  />
                  <ContactList
                    contact={contact}
                    labels={{
                      address: labels("address"),
                      phone: labels("phone"),
                      email: labels("email"),
                      hours: labels("hours"),
                      map: labels("map"),
                    }}
                    className="mt-10 grid gap-x-10 gap-y-8 text-lead sm:grid-cols-2 [&>div]:border-t [&>div]:border-line [&>div]:pt-5"
                  />
                </div>
                {sketch && (
                  <div className="lg:col-span-6">
                    <AreaSketch title={t("mapTitle")} note={t("mapNote")} alt={t("mapAlt")} />
                  </div>
                )}
              </div>
            </Container>
          </Section>
        )}

        {contact.email && (
          <Section id="reach-topics" labelledBy="reach-topics-title" tone="sand">
            <Container>
              <SectionHeader
                id="reach-topics-title"
                lines={[t("topicsLine1"), t("topicsLine2")]}
                body={t("topicsBody")}
              />
              <ul className="mt-12 grid gap-px border border-line bg-line sm:grid-cols-2 md:mt-16 lg:grid-cols-3">
                {topics.map(({ title, text }) => (
                  <li key={title} className="bg-surface">
                    <a
                      href={`mailto:${contact.email}?subject=${encodeURIComponent(title)}`}
                      className="group/topic flex h-full flex-col justify-between gap-10 p-6 transition-colors duration-base hover:bg-ink-950 hover:text-paper md:p-8"
                    >
                      <span>
                        <span className="block font-display text-h3">{title}</span>
                        <span className="mt-2 block text-small text-muted transition-colors duration-base group-hover/topic:text-paper/80">
                          {text}
                        </span>
                      </span>
                      <ArrowRight
                        aria-hidden="true"
                        className="size-5 text-accent transition-[translate,color] duration-base ease-out-expo group-hover/topic:translate-x-1 group-hover/topic:text-gold-400 rtl:-scale-x-100 rtl:group-hover/topic:-translate-x-1"
                      />
                    </a>
                  </li>
                ))}
              </ul>
            </Container>
          </Section>
        )}
      </Reveal>

      <NextSector
        href="/about"
        label={t("nextLabel")}
        name={nav("about")}
        picture={pageOpenings.about.wide.poster}
      />
    </>
  );
}
