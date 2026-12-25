import { getLocale, getTranslations } from "next-intl/server";

import { Container } from "@/components/layout/Container";
import { Section } from "@/components/layout/Section";
import { Reveal } from "@/components/motion/Reveal";
import { Button } from "@/components/ui/Button";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { getContact, getJobs } from "@/lib/content";

const SHOWN = 5;

/** Open roles beside a short invitation. Nothing when there are none. */
export async function CareersSection() {
  const [t, locale] = await Promise.all([getTranslations("Home.careers"), getLocale()]);
  const [jobs, contact] = await Promise.all([getJobs(locale), getContact(locale)]);
  if (jobs.length === 0) return null;

  return (
    <Reveal>
      <Section id="careers" labelledBy="careers-title" tone="sand">
        <Container>
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
            <SectionHeader
              id="careers-title"
              layout="stack"
              lines={[t("headlineLine1"), t("headlineLine2")]}
              lead={t("body")}
              action={
                contact.email && (
                  <Button
                    href={`mailto:${contact.email}?subject=${encodeURIComponent(t("applySubject"))}`}
                  >
                    {t("apply")}
                  </Button>
                )
              }
              className="lg:col-span-5"
            />
            <div className="lg:col-span-7">
              <h3 id="careers-list" className="text-small font-semibold text-accent">
                {t("listTitle")}
              </h3>
              <ul aria-labelledby="careers-list" className="mt-4 border-b border-line">
                {jobs.slice(0, SHOWN).map((job) => (
                  <li
                    key={job.id}
                    className="grid gap-1 border-t border-line py-5 md:grid-cols-[1fr_auto] md:items-baseline md:gap-8"
                  >
                    <p className="font-display text-h3 wrap-break-word">{job.title}</p>
                    <p className="text-small text-muted">
                      {[job.department, job.location].filter(Boolean).join(" · ")}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Container>
      </Section>
    </Reveal>
  );
}
