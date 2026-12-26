import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { Container } from "@/components/layout/Container";
import { Section } from "@/components/layout/Section";
import { Reveal } from "@/components/motion/Reveal";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import { JobRows } from "@/components/pages/JobRows";
import { NextSector } from "@/components/sectors/NextSector";
import { SectorHero } from "@/components/sectors/SectorHero";
import { SectorProcess } from "@/components/sectors/SectorProcess";
import { Button } from "@/components/ui/Button";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { pageOpenings } from "@/lib/config/site";
import { DEMO_CONTENT, getJobs } from "@/lib/content";
import { createCompanyMetadata } from "@/lib/seo/metadata";

export const instant = false;

type Props = PageProps<"/[locale]/careers">;

interface Point {
  title: string;
  text: string;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return createCompanyMetadata((await params).locale, "careers");
}

/** Working at Alder. What we offer and how to apply are sample texts. */
export default async function CareersPage({ params }: Props) {
  const { locale } = await params;
  const [t, actions, nav, jobs] = await Promise.all([
    getTranslations({ locale, namespace: "Pages.careers" }),
    getTranslations({ locale, namespace: "Actions" }),
    getTranslations({ locale, namespace: "Nav" }),
    getJobs(locale),
  ]);

  return (
    <>
      <SectorHero
        short
        id="jobs-title"
        title={t("title")}
        statement={t("statement")}
        opening={pageOpenings.careers}
        breadcrumb={<Breadcrumbs items={[{ label: t("title") }]} />}
        actions={
          jobs.length > 0 && (
            <Button href={{ pathname: "/careers", hash: "jobs-roles" }} variant="solid">
              {actions("allRoles")}
            </Button>
          )
        }
      />
      <Reveal>
        {DEMO_CONTENT && (
          <Section id="jobs-why" labelledBy="jobs-why-title" tone="light">
            <Container>
              <SectionHeader id="jobs-why-title" lines={[t("whyLine1"), t("whyLine2")]} />
              <ul className="mt-12 grid gap-x-10 gap-y-8 md:mt-16 md:grid-cols-3">
                {(t.raw("why") as Point[]).map(({ title, text }) => (
                  <li key={title} className="border-t border-line pt-6">
                    <h3 className="font-display text-h3">{title}</h3>
                    <p className="mt-3 text-body text-pretty text-muted">{text}</p>
                  </li>
                ))}
              </ul>
            </Container>
          </Section>
        )}

        <Section id="jobs-roles" labelledBy="jobs-roles-title" tone="sand">
          <Container>
            <SectionHeader
              id="jobs-roles-title"
              lines={[t("rolesLine1"), t("rolesLine2")]}
              body={jobs.length > 0 ? t("rolesBody") : t("empty")}
              action={jobs.length === 0 && <Button href="/contact">{actions("contactUs")}</Button>}
            />
            {jobs.length > 0 && (
              <div className="mt-12 md:mt-16">
                <JobRows jobs={jobs} labelledBy="jobs-roles-title" />
              </div>
            )}
          </Container>
        </Section>

        {DEMO_CONTENT && (
          <Section id="jobs-steps" labelledBy="jobs-steps-title" tone="dark">
            <Container>
              <SectionHeader id="jobs-steps-title" lines={[t("stepsLine1"), t("stepsLine2")]} />
              <SectorProcess steps={t.raw("steps") as Point[]} />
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
