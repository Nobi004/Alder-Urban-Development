/**
 * The text fields the public site reads from each structured block. They
 * mirror the parsers in `src/lib/api/content.ts`.
 *
 * The lists of a sector scene (categories, rooms, services …) are left out:
 * their entries name keys in the site messages, not text.
 */
type Content = Record<string, unknown>;

const SECTOR_TITLES: Record<string, string[]> = {
  food: ["categoriesTitle", "galleryTitle"],
  hospitality: ["amenitiesTitle", "roomsTitle"],
  fuel: ["servicesTitle", "experienceTitle"],
};

interface Shape {
  /** How many headline lines the site shows. */
  lines: number;
  texts: string[];
  /** The fields that hold running text, in reading order. */
  prose: string[];
}

function shapeOf(blockType: string, entityId: string): Shape | null {
  switch (blockType) {
    case "hero":
      return {
        lines: 3,
        texts: ["eyebrow", "statement", "subtitle", "scrollLabel"],
        prose: ["statement", "subtitle"],
      };
    case "intro":
      return {
        lines: 2,
        texts: ["label", "lead", "body", "indexLabel"],
        prose: ["lead", "body"],
      };
    case "sector_scene":
      return {
        lines: 2,
        texts: ["lead", "body", ...(SECTOR_TITLES[entityId] ?? [])],
        prose: ["lead", "body"],
      };
    default:
      return null;
  }
}

function emptyFields(shape: Shape): Content {
  return {
    headlineLines: Array<string>(shape.lines).fill(""),
    ...Object.fromEntries(shape.texts.map((name) => [name, ""])),
  };
}

const isFilled = (value: unknown): boolean =>
  Array.isArray(value) ? value.some(isFilled) : value != null && value !== "";

interface TextNode {
  type?: string;
  text?: string;
  content?: TextNode[];
}

/** The document's text, one entry per heading or paragraph. */
function readDocument(node: TextNode): { heading: boolean; text: string }[] {
  const children = Array.isArray(node.content) ? node.content : [];
  const inline = children.some((child) => child.type === "text" || child.type === "hardBreak");
  if (!inline) return children.flatMap(readDocument);
  const text = children
    .map((child) => (child.type === "hardBreak" ? "\n" : (child.text ?? "")))
    .join("")
    .trim();
  return text ? [{ heading: node.type === "heading", text }] : [];
}

/** True when the public site would find none of its fields in this block. */
export function needsRepair(blockType: string, entityId: string, content: Content): boolean {
  const shape = shapeOf(blockType, entityId);
  if (!shape) return false;
  return (
    content.type === "doc" ||
    !Object.keys(emptyFields(shape)).some((name) => name in content)
  );
}

/**
 * The same content with the named fields of its block type. Text from a
 * rich-text document moves into them: headings to the headline, the rest to
 * the running text. Nothing filled in is dropped.
 */
export function toNamedFields(blockType: string, entityId: string, content: Content): Content {
  const shape = shapeOf(blockType, entityId);
  if (!shape) return content;

  const isDocument = content.type === "doc";
  const kept = Object.fromEntries(
    Object.entries(content).filter(
      ([name, value]) =>
        isFilled(value) && !(isDocument && (name === "type" || name === "content")),
    ),
  );
  const fields: Content = { ...emptyFields(shape), ...kept };
  if (!isDocument) return fields;

  const lines = Array.isArray(kept.headlineLines) ? kept.headlineLines.filter(isFilled) : [];
  const last = shape.prose[shape.prose.length - 1];
  for (const { heading, text } of readDocument(content as TextNode)) {
    if (heading && lines.length < shape.lines) {
      lines.push(text);
      continue;
    }
    const free = shape.prose.find((name) => !isFilled(fields[name]));
    if (free) fields[free] = text;
    else fields[last] = `${String(fields[last])}\n\n${text}`;
  }
  while (lines.length < shape.lines) lines.push("");
  fields.headlineLines = lines;
  return fields;
}

/**
 * Content for a new block after its type or entity changed. Text already
 * typed stays; an empty form takes the fields of the new type.
 */
export function newBlockContent(
  blockType: string,
  entityId: string,
  content: Content = {},
): Content {
  if (shapeOf(blockType, entityId)) return toNamedFields(blockType, entityId, content);
  const hasText = Object.entries(content).some(
    ([name, value]) => name !== "type" && isFilled(value),
  );
  return hasText ? content : { type: "doc", content: [] };
}
