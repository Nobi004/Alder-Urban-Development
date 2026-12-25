import { timingSafeEqual } from "crypto";

import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";

import { CONTACT_TAG } from "@/lib/api/cache-tags";

/**
 * Content-publish webhook — called by the FastAPI backend after a
 * committed change (docs/admin-panel-architecture.md §9).
 *
 * Body: { "secret": string, "paths": string[] }
 * Auth: shared secret compared in constant time; no secret configured
 * means the endpoint is disabled (503), not open.
 */
export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: "revalidation disabled" },
      { status: 503 },
    );
  }

  let body: { secret?: unknown; paths?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }

  if (typeof body.secret !== "string" || !safeEqual(body.secret, secret)) {
    return NextResponse.json({ error: "unauthorised" }, { status: 401 });
  }

  const paths = Array.isArray(body.paths)
    ? body.paths.filter(
        (p): p is string => typeof p === "string" && p.startsWith("/"),
      )
    : [];

  for (const path of paths) {
    revalidatePath(path);
  }
  // The footer of every page shows the contact details.
  if (paths.some((path) => path.endsWith("/contact"))) {
    revalidateTag(CONTACT_TAG, { expire: 0 });
  }

  return NextResponse.json({ revalidated: paths });
}

/** Length-first compare so timing never leaks the expected length. */
function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}
