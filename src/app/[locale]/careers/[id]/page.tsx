import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";

import { Container } from "@/components/layout/Container";
import { Section } from "@/components/layout/Section";
import { Reveal } from "@/components/motion/Reveal";
import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import { JobRows } from "@/components/pages/JobRows";
import { PageBand } from "@/components/pages/PageBand";
import { Prose } from "@/components/pages/Prose";
import { Button } from "@/components/ui/Button";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { routing } from "@/i18n/routing";
import { getContact, getJobs } from "@/lib/content";
import { createMetadata } from "@/lib/seo/metadata";
import { decodeSegment } from "@/lib/utils/decodeSegment";

export const instant = false;

type Props = PageProps<"/[locale]/careers/[id]">;

const MORE = 4;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, id } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const job = (await getJobs(locale)).find((item) => item.id === decodeSegment(id));
  if (!job) return {};
  const opening = job.description.find((block) => block.kind === "paragraph");
  return createMetadata(locale, {
    path: `/careers/${encodeURIComponent(job.id)}`,
    title: job.title,
    description: opening?.kind === "paragraph" ? opening.text : job.title,
  });
}

/** One open role: what the work is, what it needs, and how to apply. */
export default async function JobPage({ params }: Props) {
  const { locale, id } = await params;
  const [t, jobs, contact] = await Promise.all([
    getTranslations({ locale, namespace: "Pages.careers" }),
    getJobs(locale),
    getContact(locale),
  ]);
  const job = jobs.find((item) => item.id === decodeSegment(id));
  if (!job) notFound();
  const others = jobs.filter((item) => item !== job).slice(0, MORE);
  const subject = encodeURIComponent(`${t("applySubject")}: ${job.title}`);
  const facts = [
    [t("department"), job.department],
    [t("location"), job.location],
  ].filter(([, value]) => value);

  return (
    <Reveal>
      <PageBand
        id="job-title"
        title={job.title}
        breadcrumb={
          <Breadcrumbs items={[{ label: t("title"), href: "/careers" }, { label: job.title }]} />
        }
      >
        <div className="mt-8 flex flex-wrap items-end justify-between gap-x-12 gap-y-8 md:mt-10">
          <dl className="flex flex-wrap gap-x-12 gap-y-4 text-body">
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt className="text-label font-medium text-paper/75">{label}</dt>
                <dd className="mt-1">{value}</dd>
              </div>
            ))}
          </dl>
          {contact.email && (
            <Button href={`mailto:${contact.email}?subject=${subject}`} variant="solid">
              {t("apply")}
            </Button>
          )}
        </div>
      </PageBand>

      <Section id="job-details" labelledBy="job-about-title" tone="light">
        <Container>
          <div className="grid gap-14 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-7">
              <h2 id="job-about-title" className="font-display text-h2 tracking-display">
                {t("about")}
              </h2>
              <Prose blocks={job.description} className="mt-7 text-lead" />
            </div>
            {job.requirements.length > 0 && (
              <div className="lg:col-span-5">
                <h2 className="font-display text-h2 tracking-display">{t("requirements")}</h2>
                <ul className="mt-7 border-b border-line">
                  {job.requirements.map((line) => (
                    <li key={line} className="relative border-t border-line py-4 text-body">
                      <span
                        aria-hidden="true"
                        className="absolute start-0 -top-px h-0.5 w-10 bg-gold-500"
                      />
                      {line}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </Container>
      </Section>

      {others.length > 0 && (
        <Section id="job-more" labelledBy="job-more-title" tone="sand">
          <Container>
            <SectionHeader id="job-more-title" lines={[t("other")]} />
            <div className="mt-10 md:mt-14">
              <JobRows jobs={others} labelledBy="job-more-title" />
            </div>
          </Container>
        </Section>
      )}
    </Reveal>
  );
}
