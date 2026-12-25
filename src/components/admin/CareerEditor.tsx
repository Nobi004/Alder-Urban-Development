"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import type { Career, CareerUpdateResponse } from "@/lib/admin/types";
import { AIAssistButton } from "@/components/admin/AIAssistButton";

const INPUT =
  "w-full rounded border border-ink-100 bg-paper px-3 py-2 text-sm text-ink-900 focus:border-gold-600 focus:outline-none disabled:opacity-60";
const LIST_PATH = "/admin/careers";
const LABEL = "mb-1 block text-xs font-medium tracking-label text-ink-500";

function newCareer() {
  return {
    id: "",
    title: "",
    department: "",
    location: "",
    description_en: "",
    description_ar: "",
    requirements_en: "",
    requirements_ar: "",
    status: "draft" as const,
    created_at: "",
    updated_at: "",
  };
}

type Status =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved"; message: string }
  | { kind: "error"; message: string };

interface CareerEditorProps {
  /** Row to open for editing (from `?edit=<id>` on the list page). */
  initialEditing?: Career | null;
  canManage: boolean;
  disabled?: boolean;
}

export function CareerEditor({
  canManage,
  disabled = false,
  initialEditing = null,
}: CareerEditorProps) {
  const [editing, setEditing] = useState<Career | null>(initialEditing);
  const [draft, setDraft] = useState<Career | null>(initialEditing);
  const router = useRouter();
  const [status, setStatus] = useState<Status>({ kind: "idle" });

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

  function startCreate() {
    setDraft(newCareer());
    setStatus({ kind: "idle" });
  }

  /** `nextStatus` overrides the draft: state set in the same click is not visible yet. */
  async function handleSave(nextStatus?: Career["status"]) {
    if (!draft) return;
    setStatus({ kind: "saving" });
    try {
      const res = await fetch(
        draft.id ? `/api/v1/careers/${draft.id}` : "/api/v1/careers",
        {
          method: draft.id ? "PUT" : "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            title: draft.title,
            department: draft.department,
            location: draft.location,
            description_en: draft.description_en,
            description_ar: draft.description_ar,
            requirements_en: draft.requirements_en,
            requirements_ar: draft.requirements_ar,
            status: nextStatus ?? draft.status,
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
            typeof data?.detail === "string" ? data.detail : "Save failed",
        });
        return;
      }
      // POST returns the bare row; only PUT reports `updated_fields`.
      let message = "Created";
      if (draft.id) {
        const body = (await res.json()) as CareerUpdateResponse;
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

  async function handleDelete() {
    if (!editing) return;
    if (!window.confirm(`Delete "${editing.title}"? This is audited.`)) return;
    try {
      const res = await fetch(`/api/v1/careers/${editing.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setStatus({ kind: "error", message: "Delete failed" });
        return;
      }
      done("Deleted");
    } catch {
      setStatus({ kind: "error", message: "Cannot reach the admin API" });
    }
  }

  return (
    <div className="space-y-6">
      {!editing && canManage ? (
        <>
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl text-ink-950">Create opening</h2>
            <button
              type="button"
              onClick={startCreate}
              disabled={busy || !canManage}
              className="rounded border border-ink-100 px-3 py-1.5 text-xs text-ink-700 transition-colors hover:bg-ink-100 disabled:opacity-60"
            >
              Add opening
            </button>
          </div>

          {draft ? (
            <form onSubmit={(e) => { e.preventDefault(); handleSave(); }} className="rounded-lg border border-ink-100 bg-white p-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-4">
                <div>
                  <label className={LABEL}>Title</label>
                  <input
                    className={INPUT}
                    value={draft.title}
                    onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                    placeholder="Project Manager"
                    required
                  />
                </div>
                <div>
                  <label className={LABEL}>Department</label>
                  <input
                    className={INPUT}
                    value={draft.department}
                    onChange={(e) =>
                      setDraft({ ...draft, department: e.target.value })
                    }
                    placeholder="Development"
                    required
                  />
                </div>
                <div>
                  <label className={LABEL}>Location</label>
                  <input
                    className={INPUT}
                    value={draft.location}
                    onChange={(e) => setDraft({ ...draft, location: e.target.value })}
                    placeholder="Dubai"
                    required
                  />
                </div>
                <div className="flex items-end">
                  <label className={LABEL}>Status</label>
                  <select
                    className={INPUT}
                    value={draft.status}
                    onChange={(e) =>
                      setDraft({ ...draft, status: e.target.value as "draft" | "published" })
                    }
                    disabled={!canManage}
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                  </select>
                </div>
              </div>

              <div>
                <label className={LABEL}>Description (EN)</label>
                <div className="flex items-center gap-2">
                  <textarea
                    className={INPUT}
                    rows={4}
                    value={draft.description_en}
                    onChange={(e) =>
                      setDraft({ ...draft, description_en: e.target.value })
                    }
                    required
                    disabled={!canManage}
                  />
                  <AIAssistButton
                    contentType="careers"
                    currentText={draft.description_en}
                    locale="en"
                    onResult={(result) =>
                      setDraft({ ...draft, description_en: result })
                    }
                    disabled={disabled || !canManage}
                  />
                </div>
              </div>
              <div>
                <label className={LABEL}>Description (AR)</label>
                <div className="flex items-center gap-2">
                  <textarea
                    className={INPUT}
                    rows={4}
                    dir="rtl"
                    value={draft.description_ar}
                    onChange={(e) =>
                      setDraft({ ...draft, description_ar: e.target.value })
                    }
                    required
                    disabled={!canManage}
                  />
                  <AIAssistButton
                    contentType="careers"
                    currentText={draft.description_ar}
                    locale="ar"
                    onResult={(result) =>
                      setDraft({ ...draft, description_ar: result })
                    }
                    disabled={disabled || !canManage}
                  />
                </div>
              </div>
              <div>
                <label className={LABEL}>Requirements (EN)</label>
                <div className="flex items-center gap-2">
                  <textarea
                    className={INPUT}
                    rows={4}
                    value={draft.requirements_en}
                    onChange={(e) =>
                      setDraft({ ...draft, requirements_en: e.target.value })
                    }
                    required
                    disabled={!canManage}
                  />
                  <AIAssistButton
                    contentType="careers"
                    currentText={draft.requirements_en}
                    locale="en"
                    onResult={(result) =>
                      setDraft({ ...draft, requirements_en: result })
                    }
                    disabled={disabled || !canManage}
                  />
                </div>
              </div>
              <div>
                <label className={LABEL}>Requirements (AR)</label>
                <div className="flex items-center gap-2">
                  <textarea
                    className={INPUT}
                    rows={4}
                    dir="rtl"
                    value={draft.requirements_ar}
                    onChange={(e) =>
                      setDraft({ ...draft, requirements_ar: e.target.value })
                    }
                    required
                    disabled={!canManage}
                  />
                  <AIAssistButton
                    contentType="careers"
                    currentText={draft.requirements_ar}
                    locale="ar"
                    onResult={(result) =>
                      setDraft({ ...draft, requirements_ar: result })
                    }
                    disabled={disabled || !canManage}
                  />
                </div>
              </div>
            
              <div className="flex items-center gap-4 pt-4 border-t border-ink-100">
                <button
                  type="submit"
                  disabled={busy || !canManage}
                  className="rounded bg-ink-950 px-5 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-ink-700 disabled:opacity-60"
                >
                  {busy ? "Saving…" : "Save opening"}
                </button>
                <button
                  type="button"
                  onClick={() => { setDraft(null); setStatus({ kind: "idle" }); }}
                  className="rounded border border-ink-100 px-4 py-2 text-sm text-ink-700 hover:bg-ink-50"
                >
                  Cancel
                </button>
                {status.kind === "saved" ? (
                  <p role="status" className="text-sm text-gold-600">{status.message}</p>
                ) : null}
                {status.kind === "error" ? (
                  <p role="alert" className="text-sm text-gold-600">{status.message}</p>
                ) : null}
              </div>
            </form>
          ) : null}
        </>
      ) : (
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl text-ink-950">Careers</h2>
          {canManage && !editing ? (
            <button
              type="button"
              onClick={startCreate}
              disabled={busy}
              className="rounded border border-ink-100 px-3 py-1.5 text-xs text-ink-700 transition-colors hover:bg-ink-100 disabled:opacity-60"
            >
              Create opening
            </button>
          ) : null}
        </div>
      )}

      {editing && canManage ? (
        <div className="rounded-lg border border-ink-100 bg-white p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl text-ink-950">Edit opening</h2>
            <button
              type="button"
              onClick={close}
              className="text-xs text-ink-500 hover:text-ink-900"
            >
              Done
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label className={LABEL}>Title</label>
              <input
                className={INPUT}
                value={draft?.title ?? ""}
                onChange={(e) => setDraft(draft ? { ...draft, title: e.target.value } : null)}
                disabled={!canManage}
              />
            </div>
            <div>
              <label className={LABEL}>Department</label>
              <input
                className={INPUT}
                value={draft?.department ?? ""}
                onChange={(e) => setDraft(draft ? { ...draft, department: e.target.value } : null)}
                disabled={!canManage}
              />
            </div>
            <div>
              <label className={LABEL}>Location</label>
              <input
                className={INPUT}
                value={draft?.location ?? ""}
                onChange={(e) => setDraft(draft ? { ...draft, location: e.target.value } : null)}
                disabled={!canManage}
              />
            </div>
            <div className="flex items-end">
              <label className={LABEL}>Status</label>
              <select
                className={INPUT}
                value={draft?.status ?? "draft"}
                onChange={(e) => setDraft(draft ? { ...draft, status: e.target.value as "draft" | "published" } : null)}
                disabled={!canManage}
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </div>
          </div>

          <div>
            <label className={LABEL}>Description (EN)</label>
            <textarea
              className={INPUT}
              rows={4}
              value={draft?.description_en ?? ""}
              onChange={(e) => setDraft(draft ? { ...draft, description_en: e.target.value } : null)}
              disabled={!canManage}
            />
          </div>
          <div>
            <label className={LABEL}>Description (AR)</label>
            <textarea
              className={INPUT}
              rows={4}
              dir="rtl"
              value={draft?.description_ar ?? ""}
              onChange={(e) => setDraft(draft ? { ...draft, description_ar: e.target.value } : null)}
              disabled={!canManage}
            />
          </div>
          <div>
            <label className={LABEL}>Requirements (EN)</label>
            <textarea
              className={INPUT}
              rows={4}
              value={draft?.requirements_en ?? ""}
              onChange={(e) => setDraft(draft ? { ...draft, requirements_en: e.target.value } : null)}
              disabled={!canManage}
            />
          </div>
          <div>
            <label className={LABEL}>Requirements (AR)</label>
            <textarea
              className={INPUT}
              rows={4}
              dir="rtl"
              value={draft?.requirements_ar ?? ""}
              onChange={(e) => setDraft(draft ? { ...draft, requirements_ar: e.target.value } : null)}
              disabled={!canManage}
            />
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-ink-100">
            <span className="text-xs tracking-label text-ink-500">Changes are saved and audited.</span>
            <button
              type="button"
              onClick={() => handleSave()}
              disabled={busy || !canManage}
              className="rounded bg-ink-950 px-5 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-ink-700 disabled:opacity-60"
            >
              {busy ? "Saving…" : "Save opening"}
            </button>
            {editing.status !== "published" ? (
              <button
                type="button"
                onClick={() => handleSave("published")}
                disabled={busy || !canManage}
                className="rounded border border-gold-600 px-4 py-2 text-xs text-gold-600 hover:bg-gold-50 disabled:opacity-60"
              >
                Publish now
              </button>
            ) : null}
            <button
              type="button"
              onClick={handleDelete}
              disabled={busy || !canManage}
              className="rounded border border-gold-600 px-4 py-2 text-xs text-gold-600 hover:bg-gold-50 disabled:opacity-60"
            >
              Delete
            </button>
          </div>

          {status.kind === "saved" ? (
            <p role="status" className="text-sm text-gold-600">{status.message}</p>
          ) : null}
          {status.kind === "error" ? (
            <p role="alert" className="text-sm text-gold-600">{status.message}</p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
