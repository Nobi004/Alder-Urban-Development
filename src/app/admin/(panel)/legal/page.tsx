import { AdminApiError, adminFetch } from "@/lib/admin/api";
import { getCurrentAdmin } from "@/lib/admin/session";
import type { Legal } from "@/lib/admin/types";
import { LegalEditor } from "@/components/admin/LegalEditor";
import { SessionExpired } from "@/components/admin/SessionExpired";

export const instant = false;

export const metadata = { title: "Legal" };

const PAGE_TYPES = [
  { key: "privacy", label: "Privacy Policy" },
  { key: "terms", label: "Terms of Service" },
] as const;

/**
 * Server component: lists legal pages and hands the edit forms to a client
 * component.
 */
export default async function LegalPage() {
  const user = await getCurrentAdmin();
  if (!user) return <SessionExpired />;

  let pages: Legal[] = [];
  let error: string | null = null;
  try {
    pages = await Promise.all(
      PAGE_TYPES.map((pt) =>
        adminFetch<Legal>(`/legal/${pt.key}`).catch((e: unknown) => {
          // Not saved yet — that's OK, the editor creates it.
          if (e instanceof AdminApiError && e.status === 404) return null;
          throw e;
        }),
      ),
    ).then((results) => results.filter((p): p is Legal => p !== null));
  } catch (e) {
    error =
      e instanceof AdminApiError
        ? e.message
        : "Could not load legal pages — is the backend running?";
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-ink-950">Legal</h1>
        <p className="mt-1 max-w-3xl text-sm text-ink-500">
          Legal pages (privacy policy, terms of service), bilingual (EN/AR).
        </p>
      </div>

      {error ? (
        <p role="alert" className="rounded border border-gold-600/40 bg-white px-4 py-3 text-sm text-gold-600">
          {error}
        </p>
      ) : (
        <LegalEditor
          pages={pages}
          canManage={user.role !== "viewer"}
        />
      )}
    </div>
  );
}
