import { getTranslations } from "next-intl/server";

import { Marquee } from "@/components/motion/Marquee";
import { sectorNav } from "@/lib/config/site";

const FILLED = "text-paper";
/* Strokes show the joins between Arabic letters, so RTL dims the fill instead.
   The colour is opaque: with alpha, overlapping letters paint the joins twice. */
const OUTLINED =
  "ltr:text-transparent ltr:[-webkit-text-stroke:1px_var(--color-paper)] rtl:text-ink-300";

/**
 * Moving line of sector names between the hero and the introduction.
 *
 * Decorative repetition of the navigation, so it has no heading, landmark
 * or links.
 */
export async function SectorRibbon() {
  const nav = await getTranslations("Nav");
  const a11y = await getTranslations("A11y");

  const names = sectorNav.map((item) => nav(item.labelKey));

  return (
    <div className="border-y border-white/10 bg-ink-950 py-10 text-paper md:py-14">
      <Marquee
        pauseLabel={a11y("pauseMotion")}
        playLabel={a11y("playMotion")}
      >
        <span className="inline-flex shrink-0 items-center font-display text-[clamp(2.5rem,7vw,6rem)] leading-[1.1] font-light tracking-display whitespace-nowrap motion-reduce:flex motion-reduce:flex-wrap motion-reduce:whitespace-normal motion-reduce:px-6 noscript:px-6 noscript:flex noscript:flex-wrap noscript:whitespace-normal rtl:leading-[1.4]">
          {/* Two passes: with an odd number of names, one pass would put two
              filled names side by side where the loop repeats. */}
          {[...names, ...names].map((name, index) => {
            const repeated = index >= names.length;

            return (
              <span
                key={index}
                aria-hidden={repeated || undefined}
                className={`inline-flex shrink-0 items-center ${repeated ? "motion-reduce:hidden noscript:hidden" : ""}`}
              >
                <span className={index % 2 === 0 ? FILLED : OUTLINED}>
                  {name}
                </span>
                <span
                  aria-hidden="true"
                  className="mx-8 size-2 shrink-0 rotate-45 bg-gold-400 md:mx-14 md:size-3"
                />
              </span>
            );
          })}
        </span>
      </Marquee>
    </div>
  );
}
