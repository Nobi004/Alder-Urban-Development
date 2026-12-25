import { getTranslations } from "next-intl/server";

import { Container } from "@/components/layout/Container";
import { Section } from "@/components/layout/Section";
import { Reveal } from "@/components/motion/Reveal";
import { SectionHeader } from "@/components/ui/SectionHeader";

interface Point {
  title: string;
  text: string;
}

/** What the three sectors share: four strengths, and how a job runs. */
export async function WhyAlder() {
  const t = await getTranslations("Home.why");
  const strengths = t.raw("strengths") as Point[];
  const steps = t.raw("steps") as Point[];

  return (
    <Reveal>
      <Section id="why-alder" labelledBy="why-alder-title" tone="dark">
        <Container>
          <SectionHeader
            id="why-alder-title"
            lines={[t("headlineLine1"), t("headlineLine2")]}
            lead={t("lead")}
          />
          <ul className="mt-14 grid gap-x-12 gap-y-10 md:mt-20 md:grid-cols-2 md:gap-y-14">
            {strengths.map(({ title, text }) => (
              <li key={title} className="border-t border-line pt-6">
                <h3 className="font-display text-h3">{title}</h3>
                <p className="mt-3 max-w-[30rem] text-body text-pretty text-muted">{text}</p>
              </li>
            ))}
          </ul>

          <h3 className="mt-20 text-small font-semibold text-accent md:mt-28">{t("stepsTitle")}</h3>
          <ol className="mt-8 grid gap-8 md:grid-cols-4 md:gap-6">
            {steps.map(({ title, text }, index) => (
              <li key={title} className="relative max-md:ps-12 md:pt-12">
                {/* The line that joins the steps, down on phones, across on desktop. */}
                {index < steps.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="absolute start-3.5 top-9 -bottom-7 w-px bg-line md:start-10 md:top-3.5 md:-end-4 md:bottom-auto md:h-px md:w-auto"
                  />
                )}
                <span
                  aria-hidden="true"
                  className="absolute start-0 top-0 grid size-7 place-items-center rounded-full border border-gold-400 text-label text-gold-400 tabular-nums"
                >
                  {index + 1}
                </span>
                <h4 className="text-body font-semibold">{title}</h4>
                <p className="mt-1.5 text-small text-pretty text-muted">{text}</p>
              </li>
            ))}
          </ol>
        </Container>
      </Section>
    </Reveal>
  );
}
