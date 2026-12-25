import {
  Fragment,
  type CSSProperties,
  type ElementType,
  type HTMLAttributes,
} from "react";

interface SplitRevealProps extends HTMLAttributes<HTMLElement> {
  /** One entry per authored line, as in `LineReveal`. */
  lines: readonly string[];
  /** Heading level or element. Defaults to `span`. */
  as?: ElementType;
  /** Unit that rises. Lines containing Arabic always use `word`. */
  by: "char" | "word";
}

interface Unit {
  text: string;
  /** Running position across all lines; drives the CSS stagger. */
  index: number;
}

interface SplitLine {
  byChar: boolean;
  words: Unit[][];
}

const ARABIC = /\p{Script=Arabic}/u;

function splitLines(
  lines: readonly string[],
  by: SplitRevealProps["by"],
): SplitLine[] {
  let index = 0;

  return lines.map((line) => {
    // Arabic letters join, so splitting inside a word would break the shaping.
    const byChar = by === "char" && !ARABIC.test(line);
    // Only plain spaces separate words: a no-break space keeps its words together.
    const words = line.split(" ").filter(Boolean);

    return {
      byChar,
      words: words.map((word) =>
        /*
         * Code points rather than `Intl.Segmenter`, whose rules depend on the
         * ICU version and could differ between server and browser. After NFC,
         * each accented letter in our Latin copy is a single code point.
         */
        (byChar ? Array.from(word.normalize("NFC")) : [word]).map((text) => ({
          text,
          index: index++,
        })),
      ),
    };
  });
}

function RisingUnit({ text, index }: Unit) {
  const style: CSSProperties & { "--i": number } = { "--i": index };

  return (
    <span className="motion-rise inline-block" style={style}>
      {text}
    </span>
  );
}

/**
 * `LineReveal` split further, into letters or words, for a CSS-only entrance.
 *
 * The split happens at render time with no hooks, so the server HTML already
 * holds every unit and `.motion-rise` can animate from first paint, before any
 * JavaScript loads. Scroll choreography moves `[data-line-wrap]`, never the
 * units, so the two effects cannot fight over a transform.
 */
export function SplitReveal({
  lines,
  as: Tag = "span",
  by,
  className,
  ...rest
}: SplitRevealProps) {
  return (
    <Tag className={className} {...rest}>
      {/* The accessible text: read once, and used by `aria-labelledby`. */}
      <span className="sr-only">{lines.join(" ")}</span>

      <span aria-hidden="true" className="block">
        {splitLines(lines, by).map(({ byChar, words }, lineIndex) => (
          <span
            key={lineIndex}
            data-line-wrap
            // Same descender room inside the mask as `LineReveal`.
            className="-mb-[0.16em] block overflow-hidden pb-[0.16em]"
          >
            {words.map((units, wordIndex) => (
              <Fragment key={wordIndex}>
                {/* A real space, so the line can still wrap between words. */}
                {wordIndex > 0 && " "}
                {byChar ? (
                  <span className="inline-block whitespace-nowrap">
                    {units.map((unit) => (
                      <RisingUnit key={unit.index} {...unit} />
                    ))}
                  </span>
                ) : (
                  units.map((unit) => <RisingUnit key={unit.index} {...unit} />)
                )}
              </Fragment>
            ))}
          </span>
        ))}
      </span>
    </Tag>
  );
}
