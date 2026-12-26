import { AdminApiError, adminFetch } from "@/lib/admin/api";
import { getCurrentAdmin } from "@/lib/admin/session";
import type { Contact } from "@/lib/admin/types";
import { ContactEditor } from "@/components/admin/ContactEditor";
import { SessionExpired } from "@/components/admin/SessionExpired";

export const instant = false;

export const metadata = { title: "Contact" };

/**
 * Server component: loads the singleton contact info and hands the edit
 * form to a client component.
 */
export default async function ContactPage() {
  const user = await getCurrentAdmin();
  if (!user) return <SessionExpired />;

  let contact: Contact | null = null;
  let error: string | null = null;
  try {
    contact = await adminFetch<Contact>("/contact");
  } catch (e) {
    if (e instanceof AdminApiError && e.status === 404) {
      // No contact configured yet — that's OK, the editor creates it.
    } else {
      error =
        e instanceof AdminApiError
          ? e.message
          : "Could not load contact info — is the backend running?";
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-ink-950">Contact</h1>
        <p className="mt-1 max-w-3xl text-sm text-ink-500">
          Contact information shown on the public contact page, bilingual
          (EN/AR).
        </p>
      </div>

      {error ? (
        <p role="alert" className="rounded border border-gold-600/40 bg-white px-4 py-3 text-sm text-gold-600">
          {error}
        </p>
      ) : (
        <ContactEditor initial={contact} canManage={user.role !== "viewer"} />
      )}
    </div>
  );
}
