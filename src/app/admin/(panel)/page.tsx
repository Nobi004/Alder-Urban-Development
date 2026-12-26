import Link from "next/link";

import { AdminApiError, adminFetch } from "@/lib/admin/api";
import { getCurrentAdmin } from "@/lib/admin/session";
import type { AuditEntry } from "@/lib/admin/types";
import { SessionExpired } from "@/components/admin/SessionExpired";

export const instant = false;

export const metadata = { title: "Dashboard" };

const ACTION_STYLES: Record<string, string> = {
  login: "border-ink-300 text-ink-500",
  logout: "border-ink-300 text-ink-500",
  update: "border-gold-600 text-gold-600",
  create: "border-gold-600 text-gold-600",
  delete: "border-ink-950 text-ink-950",
  publish: "border-gold-600 text-gold-600",
};

function formatUtc(iso: string): string {
  return `${iso.slice(0, 19).replace("T", " ")} UTC`;
}

export default async function DashboardPage() {
  const user = await getCurrentAdmin();
  if (!user) return <SessionExpired />;

  let recent: AuditEntry[] = [];
  let auditNotice: string | null = null;
  if (user.role === "super_admin") {
    try {
      const page = await adminFetch<{ items: AuditEntry[] }>("/audit?limit=8");
      recent = page.items;
    } catch (error) {
      auditNotice =
        error instanceof AdminApiError
          ? error.message
          : "Could not load recent activity.";
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl text-ink-950">Dashboard</h1>
        <p className="mt-1 text-sm text-ink-500">
          Welcome back, {user.name}.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Link
          href="/admin/settings"
          className="rounded-lg border border-ink-100 bg-white p-5 transition-colors hover:border-gold-600"
        >
          <p className="text-xs tracking-label text-ink-500">Manage</p>
          <p className="mt-1 font-display text-xl text-ink-950">Site settings</p>
          <p className="mt-2 text-sm text-ink-500">
            Logos, footer text, social links, analytics
          </p>
        </Link>

        {user.role === "super_admin" ? (
          <Link
            href="/admin/audit"
            className="rounded-lg border border-ink-100 bg-white p-5 transition-colors hover:border-gold-600"
          >
            <p className="text-xs tracking-label text-ink-500">Review</p>
            <p className="mt-1 font-display text-xl text-ink-950">Audit log</p>
            <p className="mt-2 text-sm text-ink-500">
              Who changed what, and when
            </p>
          </Link>
        ) : (
          <div className="rounded-lg border border-dashed border-ink-100 p-5">
            <p className="text-xs tracking-label text-ink-500">Permissions</p>
            <p className="mt-1 font-display text-xl text-ink-700">
              Your access
            </p>
            <p className="mt-2 text-sm text-ink-500">
              Role <span className="text-ink-900">{user.role}</span> — the audit
              log is reserved for super admins.
            </p>
          </div>
        )}

        <div className="rounded-lg border border-ink-100 bg-white p-5">
          <p className="text-xs tracking-label text-ink-500">Account</p>
          <p className="mt-1 font-display text-xl text-ink-950">Session</p>
          <p className="mt-2 break-all text-sm text-ink-500">{user.email}</p>
        </div>
      </div>

      {user.role === "super_admin" ? (
        <section aria-labelledby="recent-activity">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 id="recent-activity" className="font-display text-xl text-ink-950">
              Recent activity
            </h2>
            <Link
              href="/admin/audit"
              className="text-xs text-gold-600 hover:underline"
            >
              View full log →
            </Link>
          </div>

          {auditNotice ? (
            <p className="rounded border border-ink-100 bg-white px-4 py-3 text-sm text-ink-500">
              {auditNotice}
            </p>
          ) : recent.length === 0 ? (
            <p className="rounded border border-ink-100 bg-white px-4 py-3 text-sm text-ink-500">
              No recorded activity yet.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-ink-100 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-ink-100 text-xs tracking-label text-ink-500">
                  <tr>
                    <th className="px-4 py-3 font-medium">When</th>
                    <th className="px-4 py-3 font-medium">Who</th>
                    <th className="px-4 py-3 font-medium">Action</th>
                    <th className="px-4 py-3 font-medium">Record</th>
                    <th className="px-4 py-3 font-medium">Field</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((entry) => (
                    <tr key={entry.id} className="border-b border-ink-100/60 last:border-0">
                      <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs text-ink-500">
                        {formatUtc(entry.occurred_at)}
                      </td>
                      <td className="px-4 py-2.5 text-ink-700">
                        {entry.actor_email}
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`rounded border px-1.5 py-0.5 text-[10px] tracking-label ${
                            ACTION_STYLES[entry.action] ?? "border-ink-300 text-ink-700"
                          }`}
                        >
                          {entry.action}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-ink-700">
                        {entry.entity_type}
                        {entry.field_path ? (
                          <span className="text-ink-500"> · {entry.field_path}</span>
                        ) : null}
                      </td>
                      <td className="max-w-48 truncate px-4 py-2.5 text-ink-500">
                        {describeChange(entry)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}

function describeChange(entry: AuditEntry): string {
  if (entry.action === "login") return "session started";
  if (entry.action === "logout") return "session ended";
  if (entry.old_value == null && entry.new_value == null) return "—";
  return `${summarise(entry.old_value)} → ${summarise(entry.new_value)}`;
}

function summarise(value: unknown): string {
  if (value == null) return "empty";
  const text = typeof value === "string" ? value : JSON.stringify(value);
  return text.length > 40 ? `${text.slice(0, 40)}…` : text;
}
