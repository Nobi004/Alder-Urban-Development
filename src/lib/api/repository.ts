/**
 * Repository layer — fetches public-site content from the FastAPI backend
 * (`/api/v1/content`, `/api/v1/nav`). Every public page reads through this
 * layer instead of `messages/*.json` or `src/lib/demo/*`.
 *
 * Content blocks are keyed by (block_type, entity_id, locale):
 *   - block_type="hero", entity_id="" → singleton hero content
 *   - block_type="intro", entity_id="" → singleton intro content
 *   - block_type="sector_scene", entity_id="food" → food sector scene
 *   - block_type="sector_scene", entity_id="hospitality" → hospitality scene
 *   - block_type="sector_scene", entity_id="fuel" → fuel sector scene
 *
 * Only *published* blocks are returned — drafts stay invisible on the
 * public site. When a block is published/unpublished/deleted, FastAPI calls
 * the revalidation webhook (`POST /api/revalidate`) which calls
 * `revalidatePath` for both locales, so the next server render picks up
 * the change.
 */

import { cookies } from "next/headers";

import { FASTAPI_INTERNAL, SESSION_COOKIE } from "@/lib/admin/constants";
import type { ContentBlock, NavItem, News } from "@/lib/admin/types";

class RepositoryError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
    this.name = "RepositoryError";
  }
}

/**
 * Server-side fetch to FastAPI. Reads the session cookie from the request
 * and forwards it. Public reads don't require auth, but the cookie is
 * forwarded anyway for consistency with the admin shell.
 */
async function repoFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  const headers = new Headers(init?.headers);
  if (token) headers.set("cookie", `${SESSION_COOKIE}=${token}`);
  if (init?.body && !headers.has("content-type"))
    headers.set("content-type", "application/json");

  const res = await fetch(`${FASTAPI_INTERNAL}/api/v1${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });

  if (!res.ok) {
    throw new RepositoryError(res.status, await readErrorDetail(res));
  }
  return (await res.json()) as T;
}

async function readErrorDetail(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { detail?: unknown };
    if (typeof data.detail === "string") return data.detail;
    if (data.detail) return JSON.stringify(data.detail);
  } catch {
    // non-JSON error body
  }
  return res.statusText || `Request failed (${res.status})`;
}

/** Fetch one content block by (block_type, entity_id, locale). */
export async function getContentBlock(
  blockType: string,
  entityId: string,
  locale: string,
): Promise<ContentBlock | null> {
  const blocks = await repoFetch<ContentBlock[]>(
    `/content?block_type=${encodeURIComponent(blockType)}&entity_id=${encodeURIComponent(entityId)}&locale=${encodeURIComponent(locale)}&status=published`,
  );
  return blocks.length > 0 ? blocks[0] : null;
}

/** Fetch all published content blocks of a given type and locale. */
export async function getContentBlocks(
  blockType: string,
  locale: string,
): Promise<ContentBlock[]> {
  return repoFetch<ContentBlock[]>(
    `/content?block_type=${encodeURIComponent(blockType)}&locale=${encodeURIComponent(locale)}&status=published`,
  );
}

/** Fetch all published nav items. */
export async function getNavItems(): Promise<NavItem[]> {
  return repoFetch<NavItem[]>("/nav");
}

/**
 * Fetch the public news list, newest first.
 *
 * `GET /news` returns every row (drafts included), so drafts are filtered
 * here — only `status === "published"` may surface on the public site.
 * Returns an empty list when the backend is unreachable so callers can
 * fall back to placeholder copy.
 */
export async function getPublishedNews(): Promise<News[]> {
  try {
    const items = await repoFetch<News[]>("/news");
    return items.filter((item) => item.status === "published");
  } catch {
    return [];
  }
}
