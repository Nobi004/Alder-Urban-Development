import { getLocale, getTranslations } from "next-intl/server";

import { Container } from "@/components/layout/Container";
import { Section } from "@/components/layout/Section";
import { Reveal } from "@/components/motion/Reveal";
import { JobRows } from "@/components/pages/JobRows";
import { Button } from "@/components/ui/Button";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { getJobs } from "@/lib/content";

const SHOWN = 5;

/** Open roles beside a short invitation. Nothing when there are none. */
export async function CareersSection() {
  const [t, actions, jobs] = await Promise.all([
    getTranslations("Home.careers"),
    getTranslations("Actions"),
    getLocale().then(getJobs),
  ]);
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
              action={<Button href="/careers">{actions("allRoles")}</Button>}
              className="lg:col-span-5"
            />
            <div className="lg:col-span-7">
              <h3 id="careers-list" className="text-small font-semibold text-accent">
                {t("listTitle")}
              </h3>
              <div className="mt-4">
                <JobRows jobs={jobs.slice(0, SHOWN)} labelledBy="careers-list" />
              </div>
            </div>
          </div>
        </Container>
      </Section>
    </Reveal>
  );
}
