/**
 * Readable text for FastAPI errors. Safe in server and client code.
 *
 * `detail` is a sentence, or for a 422 a list of `{loc, msg}`, one per
 * rejected field.
 */

/** `["body", 0, "entity_type"]` → `Row 1, entity type`. */
function fieldName(loc: unknown): string {
  if (!Array.isArray(loc)) return "";
  const name = loc
    .slice(1)
    .map((part) =>
      typeof part === "number" ? `row ${part + 1}` : String(part).replaceAll("_", " "),
    )
    .join(", ");
  return name.charAt(0).toUpperCase() + name.slice(1);
}

function describe(item: unknown): string {
  if (typeof item === "string") return item;
  const { loc, msg } = (item ?? {}) as { loc?: unknown; msg?: unknown };
  if (typeof msg !== "string") return JSON.stringify(item);
  const field = fieldName(loc);
  return field ? `${field}: ${msg}` : msg;
}

export function formatDetail(detail: unknown): string {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) return detail.map(describe).join(". ");
  return detail ? JSON.stringify(detail) : "";
}

/** Why a request failed, or `fallback` when the answer does not say. */
export async function readError(res: Response, fallback: string): Promise<string> {
  const data = (await res.json().catch(() => null)) as { detail?: unknown } | null;
  return formatDetail(data?.detail) || fallback;
}
