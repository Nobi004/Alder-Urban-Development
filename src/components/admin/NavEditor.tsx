"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import type { NavItem, NavItemUpdateResponse } from "@/lib/admin/types";
import { AIAssistButton } from "@/components/admin/AIAssistButton";

const INPUT =
  "w-full rounded border border-ink-100 bg-paper px-3 py-2 text-sm text-ink-900 focus:border-gold-600 focus:outline-none disabled:opacity-60";
const LIST_PATH = "/admin/nav";
const LABEL = "mb-1 block text-xs font-medium tracking-label text-ink-500";

function newItem(): NavItem {
  return {
    id: "",
    label_en: "",
    label_ar: "",
    href: "",
    sort_order: 0,
    is_visible: true,
    is_external: false,
    parent_id: null,
    created_at: "",
    updated_at: "",
  };
}

type Status =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved"; message: string }
  | { kind: "error"; message: string };

interface NavEditorProps {
  /** Row to open for editing (from `?edit=<id>` on the list page). */
  initialEditing?: NavItem | null;
  initial: NavItem[];
  canEdit: boolean;
  canDelete: boolean;
  disabled?: boolean;
}

export function NavEditor({
  initial,
  canEdit,
  canDelete,
  disabled = false,
  initialEditing = null,
}: NavEditorProps) {
  const [editing, setEditing] = useState<NavItem | null>(initialEditing);
  const [draft, setDraft] = useState<NavItem | null>(initialEditing);
  const router = useRouter();
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  const parents = initial.filter(
    (i) => i.parent_id == null && i.id !== draft?.id,
  );

  function startCreate() {
    setDraft(newItem());
    setStatus({ kind: "idle" });
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    setStatus({ kind: "saving" });
    try {
      const res = await fetch(
        draft.id ? `/api/v1/nav/${draft.id}` : "/api/v1/nav",
        {
          method: draft.id ? "PUT" : "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            label_en: draft.label_en,
            label_ar: draft.label_ar,
            href: draft.href,
            sort_order: Number(draft.sort_order) || 0,
            is_visible: draft.is_visible,
            is_external: draft.is_external,
            parent_id: draft.parent_id || null,
          }),
        },
      );
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as {
          detail?: unknown;
        } | null;
        setStatus({
          kind: "error",
          message:
            typeof data?.detail === "string"
              ? data.detail
              : "Save failed",
        });
        return;
      }
      // POST returns the bare row; only PUT reports `updated_fields`.
      let message = "Created";
      if (draft.id) {
        const body = (await res.json()) as NavItemUpdateResponse;
        message = `Saved ${body.updated_fields.join(", ")}`;
      }
      done(message);
    } catch {
      setStatus({
        kind: "error",
        message: "Cannot reach the admin API — is the backend running?",
      });
    }
  }

  /** Close the form. Leaves `?edit` too, so the same row can be reopened. */
  function close() {
    setDraft(null);
    setEditing(null);
    setStatus({ kind: "idle" });
    if (initialEditing) router.push(LIST_PATH);
  }

  /** After a successful write: close the form and refetch the list. */
  function done(message: string) {
    close();
    setStatus({ kind: "saved", message });
    router.refresh();
  }

  const busy = status.kind === "saving";

  return (
    <div className="rounded-lg border border-ink-100 bg-white p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl text-ink-950">
          {editing ? "Edit nav item" : "Add nav item"}
        </h2>
        {!editing && canEdit ? (
          <button
            type="button"
            onClick={startCreate}
            disabled={busy || !canEdit}
            className="rounded border border-ink-100 px-3 py-1.5 text-xs text-ink-700 transition-colors hover:bg-ink-100 disabled:opacity-60"
          >
            Add item
          </button>
        ) : null}
      </div>

      {draft ? (
        <form onSubmit={save} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className={LABEL}>Label (EN)</label>
              <div className="flex items-center gap-2">
                <input
                  className={INPUT}
                  value={draft.label_en}
                  onChange={(e) =>
                    setDraft({ ...draft, label_en: e.target.value })
                  }
                  placeholder="About"
                  required
                  disabled={!canEdit}
                />
                <AIAssistButton
                  contentType="nav"
                  currentText={draft.label_en}
                  locale="en"
                  onResult={(result) =>
                    setDraft({ ...draft, label_en: result })
                  }
                  disabled={disabled || !canEdit}
                />
              </div>
            </div>
            <div>
              <label className={LABEL}>Label (AR)</label>
              <div className="flex items-center gap-2">
                <input
                  className={INPUT}
                  dir="rtl"
                  value={draft.label_ar}
                  onChange={(e) =>
                    setDraft({ ...draft, label_ar: e.target.value })
                  }
                  placeholder="من نحن"
                  required
                  disabled={!canEdit}
                />
                <AIAssistButton
                  contentType="nav"
                  currentText={draft.label_ar}
                  locale="ar"
                  onResult={(result) =>
                    setDraft({ ...draft, label_ar: result })
                  }
                  disabled={disabled || !canEdit}
                />
              </div>
            </div>
            <div>
              <label className={LABEL}>Href</label>
              <input
                className={INPUT}
                value={draft.href}
                onChange={(e) => setDraft({ ...draft, href: e.target.value })}
                placeholder="/en/about"
                required
              />
            </div>
            <div>
              <label className={LABEL}>Sort order</label>
              <input
                className={INPUT}
                type="number"
                value={draft.sort_order}
                onChange={(e) =>
                  setDraft({ ...draft, sort_order: Number(e.target.value) || 0 })
                }
              />
            </div>
            <div className="flex items-end">
              <label className="mr-2 text-xs font-medium tracking-label text-ink-500">
                Visible
              </label>
              <input
                type="checkbox"
                checked={draft.is_visible}
                onChange={(e) =>
                  setDraft({ ...draft, is_visible: e.target.checked })
                }
                className="rounded border-ink-100 bg-paper text-ink-900 focus:ring-gold-600 disabled:opacity-60"
                disabled={!canEdit}
              />
            </div>
            <div className="flex items-end">
              <label className="mr-2 text-xs font-medium tracking-label text-ink-500">
                External link
              </label>
              <input
                type="checkbox"
                checked={draft.is_external}
                onChange={(e) =>
                  setDraft({ ...draft, is_external: e.target.checked })
                }
                className="rounded border-ink-100 bg-paper text-ink-900 focus:ring-gold-600 disabled:opacity-60"
                disabled={!canEdit}
              />
            </div>
            <div>
              <label className={LABEL}>Parent item</label>
              <select
                className={INPUT}
                value={draft.parent_id ?? ""}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    parent_id: e.target.value || null,
                  })
                }
                disabled={!canEdit}
              >
                <option value="">(top level)</option>
                {parents.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label_en}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {!canEdit ? (
            <p className="rounded border border-ink-100 bg-white px-4 py-3 text-sm text-ink-500">
              Your role can view nav items but not change them.
            </p>
          ) : null}

          <div className="flex items-center gap-4 pt-4 border-t border-ink-100">
            <button
              type="submit"
              disabled={busy || !canEdit}
              className="rounded bg-ink-950 px-5 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-ink-700 disabled:opacity-60"
            >
              {busy ? "Saving…" : "Save item"}
            </button>
            <button
              type="button"
              onClick={close}
              className="rounded border border-ink-100 px-4 py-2 text-sm text-ink-700 hover:bg-ink-50"
            >
              Cancel
            </button>
            {status.kind === "saved" ? (
              <p role="status" className="text-sm text-gold-600">
                {status.message}
              </p>
            ) : null}
            {status.kind === "error" ? (
              <p role="alert" className="text-sm text-gold-600">
                {status.message}
              </p>
            ) : null}
          </div>
        </form>
      ) : null}

      {canDelete && editing ? (
        <div className="rounded-lg border border-gold-600/40 bg-white p-4">
          <p className="mb-3 text-sm text-gold-600">
            Deleting {editing.label_en} removes it from the menu. Any
            children are promoted to top level. The deletion is audited.
          </p>
          <button
            type="button"
            onClick={async () => {
              if (
                !window.confirm(
                  `Delete nav item "${editing.label_en}"? Children will be promoted to top level.`,
                )
              )
                return;
              try {
                const res = await fetch(`/api/v1/nav/${editing.id}`, {
                  method: "DELETE",
                });
                if (!res.ok) {
                  setStatus({
                    kind: "error",
                    message: "Delete failed",
                  });
                  return;
                }
                done("Deleted");
              } catch {
                setStatus({
                  kind: "error",
                  message: "Cannot reach the admin API",
                });
              }
            }}
            disabled={busy || !canDelete}
            className="rounded bg-gold-600 px-4 py-2 text-xs font-medium text-paper hover:bg-gold-700 disabled:opacity-60"
          >
            Delete item
          </button>
        </div>
      ) : null}

      {status.kind === "saved" ? (
        <p role="status" className="text-sm text-gold-600">{status.message}</p>
      ) : null}
      {status.kind === "error" ? (
        <p role="alert" className="text-sm text-gold-600">{status.message}</p>
      ) : null}
    </div>
  );
}
