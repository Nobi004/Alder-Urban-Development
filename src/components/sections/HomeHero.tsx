import { getTranslations } from "next-intl/server";
import { Container } from "@/components/layout/Container";
import { siteConfig } from "@/lib/config/site";

/**
 * Full-screen cinematic hero — STRUCTURE ONLY.
 *
 * The real photography / looping video will be layered into the media slot
 * below (assets land in `public/media/`). Until then the section is a dark
 * architectural composition: brand name, market and the three sectors.
 * The header renders transparent over this surface.
 */
export async function HomeHero() {
  const t = await getTranslations("Home");

  return (
    <section
      id="hero"
      aria-labelledby="hero-title"
      className="relative flex min-h-[100svh] flex-col justify-end overflow-hidden bg-ink-950 text-paper"
    >
      {/* Media slot: replace with <Image> / <video> once assets are supplied. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(to right, #ffffff 0 1px, transparent 1px 8rem)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(120% 90% at 20% 10%, rgba(154,123,79,0.22) 0%, transparent 60%)",
        }}
      />

      <Container className="relative z-10 pt-32 pb-24 md:pb-32">
        <p className="text-[0.7rem] font-medium tracking-[0.4em] uppercase text-brass-400">
          {t("hero.eyebrow")}
        </p>

        <h1
          id="hero-title"
          className="mt-8 font-latin-display text-[clamp(2.75rem,8.5vw,7.5rem)] leading-[0.95] font-light tracking-tight"
        >
          {siteConfig.name}
        </h1>

        <div className="mt-10 flex flex-col gap-6 border-t border-paper/15 pt-8 md:flex-row md:items-center md:justify-between">
          <p className="text-[0.72rem] tracking-[0.28em] uppercase text-ink-300">
            {t("hero.subtitle")}
          </p>
          <span
            aria-hidden="true"
            className="hidden h-10 w-px bg-paper/25 md:block"
          />
        </div>
      </Container>
    </section>
  );
}
