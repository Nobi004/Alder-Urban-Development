import { AdminApiError, adminFetch } from "@/lib/admin/api";
import { getCurrentAdmin } from "@/lib/admin/session";
import type { SiteSetting } from "@/lib/admin/types";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { SessionExpired } from "@/components/admin/SessionExpired";

export const instant = false;

export const metadata = { title: "Site settings" };

export default async function SettingsPage() {
  const user = await getCurrentAdmin();
  if (!user) return <SessionExpired />;

  let initial: SiteSetting | null = null;
  let error: string | null = null;
  try {
    initial = await adminFetch<SiteSetting>("/settings/site");
  } catch (e) {
    error =
      e instanceof AdminApiError
        ? e.message
        : "Could not reach the admin API — is the backend running?";
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-ink-950">Site settings</h1>
        <p className="mt-1 max-w-2xl text-sm text-ink-500">
          Branding and metadata shown across the public site. Changes take
          effect immediately after saving and are recorded in the audit log
          field by field.
        </p>
      </div>

      {error || !initial ? (
        <p
          role="alert"
          className="rounded border border-gold-600/40 bg-white px-4 py-3 text-sm text-gold-600"
        >
          {error ?? "Settings could not be loaded."}
        </p>
      ) : (
        <SettingsForm initial={initial} canEdit={user.role !== "viewer"} />
      )}
    </div>
  );
}
