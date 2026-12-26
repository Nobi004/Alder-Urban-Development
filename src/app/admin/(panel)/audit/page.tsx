import Link from "next/link";

import { AdminApiError, adminFetch } from "@/lib/admin/api";
import { getCurrentAdmin } from "@/lib/admin/session";
import type { AuditEntry, AuditPage } from "@/lib/admin/types";
import { SessionExpired } from "@/components/admin/SessionExpired";
import { AuditExportButton } from "@/components/admin/AuditExportButton";

export const instant = false;

export const metadata = { title: "Audit log" };

const LIMIT = 20;

const ACTIONS = [
  "create",
  "update",
  "delete",
  "publish",
  "unpublish",
  "restore",
  "upload",
  "replace",
  "login",
  "logout",
] as const;

const ACTION_STYLES: Record<string, string> = {
  login: "border-ink-300 text-ink-500",
  logout: "border-ink-300 text-ink-500",
  update: "border-gold-600 text-gold-600",
  create: "border-gold-600 text-gold-600",
  publish: "border-gold-600 text-gold-600",
  delete: "border-ink-950 text-ink-950",
};

type Params = {
  action?: string;
  actor?: string;
  entity?: string;
  page?: string;
};

export default async function AuditLogPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const user = await getCurrentAdmin();
  if (!user) return <SessionExpired />;

  const params = await searchParams;
  const pageNumber = Math.max(1, Number(params.page) || 1);

  const query = new URLSearchParams();
  if (params.action) query.set("action", params.action);
  if (params.actor) query.set("actor", params.actor);
  if (params.entity) query.set("entity_type", params.entity);
  query.set("limit", String(LIMIT));
  query.set("offset", String((pageNumber - 1) * LIMIT));

  let data: AuditPage | null = null;
  let error: string | null = null;
  try {
    data = await adminFetch<AuditPage>(`/audit?${query.toString()}`);
  } catch (e) {
    error =
      e instanceof AdminApiError && e.status === 403
        ? "The audit log is restricted to super admins."
        : e instanceof AdminApiError
          ? e.message
          : "Could not reach the admin API — is the backend running?";
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.total / LIMIT)) : 1;
  const hasFilters = Boolean(params.action || params.actor || params.entity);

  function pageHref(page: number): string {
    // The page's own names, not the API's: `entity` here is `entity_type` there.
    const next = new URLSearchParams();
    if (params.action) next.set("action", params.action);
    if (params.actor) next.set("actor", params.actor);
    if (params.entity) next.set("entity", params.entity);
    next.set("page", String(page));
    return `/admin/audit?${next.toString()}`;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-ink-950">Audit log</h1>
        <p className="mt-1 max-w-2xl text-sm text-ink-500">
          Every recorded action, newest first. Rows are append-only — the
          database itself rejects edits and deletions.
        </p>
      </div>

      <div className="flex items-end gap-4">
        <AuditExportButton />
      </div>

      <form
        method="get"
        action="/admin/audit"
        className="flex flex-wrap items-end gap-4 rounded-lg border border-ink-100 bg-white p-4"
      >
        <div>
          <label htmlFor="f-action" className="mb-1 block text-xs font-medium tracking-label text-ink-500">
            Action
          </label>
          <select
            id="f-action"
            name="action"
            defaultValue={params.action ?? ""}
            className="rounded border border-ink-100 bg-paper px-3 py-2 text-sm text-ink-900 focus:border-gold-600 focus:outline-none"
          >
            <option value="">All</option>
            {ACTIONS.map((action) => (
              <option key={action} value={action}>
                {action}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="f-actor" className="mb-1 block text-xs font-medium tracking-label text-ink-500">
            Who (email contains)
          </label>
          <input
            id="f-actor"
            name="actor"
            defaultValue={params.actor ?? ""}
            placeholder="e.g. editor@"
            className="rounded border border-ink-100 bg-paper px-3 py-2 text-sm text-ink-900 focus:border-gold-600 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="f-entity" className="mb-1 block text-xs font-medium tracking-label text-ink-500">
            Record type
          </label>
          <input
            id="f-entity"
            name="entity"
            defaultValue={params.entity ?? ""}
            placeholder="e.g. site_settings"
            className="rounded border border-ink-100 bg-paper px-3 py-2 text-sm text-ink-900 focus:border-gold-600 focus:outline-none"
          />
        </div>

        <div className="flex gap-2">
          <button
            type="submit"
            className="rounded bg-ink-950 px-4 py-2 text-sm font-medium text-paper transition-colors hover:bg-ink-700"
          >
            Filter
          </button>
          {hasFilters ? (
            <Link
              href="/admin/audit"
              className="rounded border border-ink-100 px-4 py-2 text-sm text-ink-700 transition-colors hover:border-ink-300"
            >
              Clear
            </Link>
          ) : null}
        </div>
      </form>

      {error ? (
        <p role="alert" className="rounded border border-gold-600/40 bg-white px-4 py-3 text-sm text-gold-600">
          {error}
        </p>
      ) : null}

      {!error && data ? (
        <>
          <p className="text-xs tracking-label text-ink-500">
            {data.total} record{data.total === 1 ? "" : "s"}
          </p>

          {data.items.length === 0 ? (
            <p className="rounded border border-ink-100 bg-white px-4 py-6 text-sm text-ink-500">
              Nothing matches these filters.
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
                    <th className="px-4 py-3 font-medium">Change</th>
                    <th className="px-4 py-3 font-medium">IP</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((entry) => (
                    <tr
                      key={entry.id}
                      className="border-b border-ink-100/60 align-top last:border-0"
                    >
                      <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs text-ink-500">
                        {entry.occurred_at.slice(0, 19).replace("T", " ")}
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
                        {entry.entity_id ? (
                          <span className="block max-w-40 truncate text-xs text-ink-500">
                            {entry.entity_id}
                          </span>
                        ) : null}
                        {entry.field_path ? (
                          <span className="block text-xs text-gold-600">
                            {entry.field_path}
                          </span>
                        ) : null}
                      </td>
                      <td className="max-w-72 px-4 py-2.5">
                        <ChangeCell entry={entry} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs text-ink-500">
                        {entry.ip_address ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {totalPages > 1 ? (
            <nav className="flex items-center justify-between text-sm" aria-label="Pagination">
              {pageNumber > 1 ? (
                <Link href={pageHref(pageNumber - 1)} className="text-gold-600 hover:underline">
                  ← Newer
                </Link>
              ) : (
                <span className="text-ink-300">← Newer</span>
              )}
              <span className="text-xs tracking-label text-ink-500">
                Page {pageNumber} of {totalPages}
              </span>
              {pageNumber < totalPages ? (
                <Link href={pageHref(pageNumber + 1)} className="text-gold-600 hover:underline">
                  Older →
                </Link>
              ) : (
                <span className="text-ink-300">Older →</span>
              )}
            </nav>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

function ChangeCell({ entry }: { entry: AuditEntry }) {
  if (entry.action === "login") {
    return <span className="text-sm text-ink-500">session started</span>;
  }
  if (entry.action === "logout") {
    return <span className="text-sm text-ink-500">session ended</span>;
  }
  if (entry.old_value == null && entry.new_value == null) {
    return <span className="text-sm text-ink-300">—</span>;
  }
  return (
    <span className="block text-xs">
      <span className="text-ink-500 line-through decoration-ink-300">
        {summarise(entry.old_value)}
      </span>
      <span className="mx-1 text-ink-300">→</span>
      <span className="text-ink-900">{summarise(entry.new_value)}</span>
    </span>
  );
}

function summarise(value: unknown): string {
  if (value == null) return "empty";
  const text = typeof value === "string" ? value : JSON.stringify(value);
  return text.length > 80 ? `${text.slice(0, 80)}…` : text;
}
