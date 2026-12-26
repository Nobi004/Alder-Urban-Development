/** One piece of a text typed in the admin panel. */
export type TextBlock =
  | { kind: "heading" | "paragraph"; text: string }
  | { kind: "list"; items: string[] };

const HEADING = /^#{1,3}\s+/;
const BULLET = /^[-*•]\s+/;

/**
 * Reads the plain text of the admin editors: an empty line separates
 * paragraphs, `## ` starts a heading and `- ` a list item. Everything becomes
 * text, never HTML.
 */
export function parseText(source: string): TextBlock[] {
  const blocks: TextBlock[] = [];
  /** Whether the next plain line continues the last paragraph. */
  let joins = false;

  for (const raw of source.split(/\r?\n/)) {
    const line = raw.trim();
    const last = blocks.at(-1);
    if (!line) {
      joins = false;
    } else if (HEADING.test(line)) {
      blocks.push({ kind: "heading", text: line.replace(HEADING, "") });
      joins = false;
    } else if (BULLET.test(line)) {
      const item = line.replace(BULLET, "");
      if (last?.kind === "list") last.items.push(item);
      else blocks.push({ kind: "list", items: [item] });
      joins = false;
    } else if (joins && last?.kind === "paragraph") {
      last.text += `\n${line}`;
    } else {
      blocks.push({ kind: "paragraph", text: line });
      joins = true;
    }
  }
  return blocks;
}

/** One entry per line, for fields that are a list by nature. */
export function parseLines(source: string): string[] {
  return source
    .split(/\r?\n/)
    .map((line) => line.trim().replace(BULLET, ""))
    .filter(Boolean);
}
