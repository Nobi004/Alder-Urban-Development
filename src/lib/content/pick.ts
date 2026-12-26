/**
 * Resolve a dotted key path (`rooms.deluxeKingName`) inside a raw block.
 *
 * Demo lists hold message keys, published lists hold what staff typed. Pass the
 * entry itself as `fallback` where it can be either.
 */
export function pick(
  block: Record<string, unknown>,
  path: string,
  fallback: string = "",
): string {
  const value = path
    .split(".")
    .reduce<unknown>(
      (node, key) => (node as Record<string, unknown>)?.[key],
      block,
    );
  return typeof value === "string" ? value : fallback;
}
