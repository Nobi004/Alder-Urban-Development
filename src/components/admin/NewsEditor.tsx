"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { readError } from "@/lib/admin/errors";
import type { News, NewsUpdateResponse } from "@/lib/admin/types";
import { AIAssistButton } from "@/components/admin/AIAssistButton";

const INPUT =
  "w-full rounded border border-ink-100 bg-paper px-3 py-2 text-sm text-ink-900 focus:border-gold-600 focus:outline-none disabled:opacity-60";
const LIST_PATH = "/admin/news";
const LABEL = "mb-1 block text-xs font-medium tracking-label text-ink-500";

function newNews() {
  return {
    id: "",
    title_en: "",
    title_ar: "",
    slug: "",
    body_en: "",
    body_ar: "",
    featured_image_url: null,
    status: "draft" as const,
    published_at: null,
    created_at: "",
    updated_at: "",
  };
}

type Status =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved"; message: string }
  | { kind: "error"; message: string };

interface NewsEditorProps {
  /** Row to open for editing (from `?edit=<id>` on the list page). */
  initialEditing?: News | null;
  canManage: boolean;
  disabled?: boolean;
}

export function NewsEditor({
  canManage,
  disabled = false,
  initialEditing = null,
}: NewsEditorProps) {
  const [editing, setEditing] = useState<News | null>(initialEditing);
  const [draft, setDraft] = useState<News | null>(initialEditing);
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
    setDraft(newNews());
    setStatus({ kind: "idle" });
  }

  /** `nextStatus` overrides the draft: state set in the same click is not visible yet. */
  async function handleSave(nextStatus?: News["status"]) {
    if (!draft) return;
    setStatus({ kind: "saving" });
    try {
      const res = await fetch(
        draft.id ? `/api/v1/news/${draft.id}` : "/api/v1/news",
        {
          method: draft.id ? "PUT" : "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            title_en: draft.title_en,
            title_ar: draft.title_ar,
            slug: draft.slug,
            body_en: draft.body_en,
            body_ar: draft.body_ar,
            featured_image_url: draft.featured_image_url || null,
            status: nextStatus ?? draft.status,
          }),
        },
      );
      if (!res.ok) {
        setStatus({ kind: "error", message: await readError(res, "Save failed") });
        return;
      }
      // POST returns the bare row; only PUT reports `updated_fields`.
      let message = "Created";
      if (draft.id) {
        const body = (await res.json()) as NewsUpdateResponse;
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
    if (!window.confirm(`Delete "${editing.title_en}"? This is audited.`)) return;
    try {
      const res = await fetch(`/api/v1/news/${editing.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setStatus({ kind: "error", message: await readError(res, "Delete failed") });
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
            <h2 className="font-display text-xl text-ink-950">Create article</h2>
            <button
              type="button"
              onClick={startCreate}
              disabled={busy || !canManage}
              className="rounded border border-ink-100 px-3 py-1.5 text-xs text-ink-700 transition-colors hover:bg-ink-100 disabled:opacity-60"
            >
              Add article
            </button>
          </div>

          {draft ? (
            <form onSubmit={(e) => { e.preventDefault(); handleSave(); }} className="rounded-lg border border-ink-100 bg-white p-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-4">
                <div>
                  <label className={LABEL}>Title (EN)</label>
                  <div className="flex items-center gap-2">
                    <input
                      className={INPUT}
                      value={draft.title_en}
                      onChange={(e) => setDraft({ ...draft, title_en: e.target.value })}
                      placeholder="Alder launches new project"
                      required
                      disabled={!canManage}
                    />
                    <AIAssistButton
                      contentType="news"
                      currentText={draft.title_en}
                      locale="en"
                      onResult={(result) => setDraft((prev) => (prev ? { ...prev, title_en: result } : null))}
                      disabled={disabled || !canManage}
                    />
                  </div>
                </div>
                <div>
                  <label className={LABEL}>Title (AR)</label>
                  <div className="flex items-center gap-2">
                    <input
                      className={INPUT}
                      dir="rtl"
                      value={draft.title_ar}
                      onChange={(e) => setDraft({ ...draft, title_ar: e.target.value })}
                      placeholder="ألدر تطلق مشروعًا جديدًا"
                      required
                      disabled={!canManage}
                    />
                    <AIAssistButton
                      contentType="news"
                      currentText={draft.title_ar}
                      locale="ar"
                      onResult={(result) => setDraft((prev) => (prev ? { ...prev, title_ar: result } : null))}
                      disabled={disabled || !canManage}
                    />
                  </div>
                </div>
                <div>
                  <label className={LABEL}>Slug</label>
                  <input
                    className={INPUT}
                    value={draft.slug}
                    onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
                    placeholder="alder-launches-new-project"
                    required
                    disabled={!canManage}
                  />
                </div>
                <div className="flex items-end">
                  <label className="mr-2 {LABEL}">Status</label>
                  <select
                    className={INPUT}
                    value={draft.status}
                    onChange={(e) => setDraft({ ...draft, status: e.target.value as "draft" | "published" })}
                    disabled={!canManage}
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                  </select>
                </div>
              </div>

              <div>
                <label className={LABEL}>Body (EN)</label>
                <div className="flex items-center gap-2">
                  <textarea
                    className={INPUT}
                    rows={4}
                    value={draft.body_en}
                    onChange={(e) => setDraft({ ...draft, body_en: e.target.value })}
                    placeholder="Write the article body…"
                    required
                    disabled={!canManage}
                  />
                  <AIAssistButton
                    contentType="news"
                    currentText={draft.body_en}
                    locale="en"
                    onResult={(result) => setDraft((prev) => (prev ? { ...prev, body_en: result } : null))}
                    disabled={disabled || !canManage}
                  />
                </div>
              </div>
              <div>
                <label className={LABEL}>Body (AR)</label>
                <div className="flex items-center gap-2">
                  <textarea
                    className={INPUT}
                    rows={4}
                    dir="rtl"
                    value={draft.body_ar}
                    onChange={(e) => setDraft({ ...draft, body_ar: e.target.value })}
                    placeholder="اكتب نص المقالة…"
                    required
                    disabled={!canManage}
                  />
                  <AIAssistButton
                    contentType="news"
                    currentText={draft.body_ar}
                    locale="ar"
                    onResult={(result) => setDraft((prev) => (prev ? { ...prev, body_ar: result } : null))}
                    disabled={disabled || !canManage}
                  />
                </div>
              </div>
              <div>
                <label className={LABEL}>Featured image URL</label>
                <input
                  className={INPUT}
                  value={draft.featured_image_url ?? ""}
                  onChange={(e) => setDraft({ ...draft, featured_image_url: e.target.value || null })}
                  placeholder="/media/…"
                  disabled={!canManage}
                />
              </div>

              <div className="flex items-center gap-4 pt-4 border-t border-ink-100">
                <button
                  type="submit"
                  disabled={busy || !canManage}
                  className="rounded bg-ink-950 px-5 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-ink-700 disabled:opacity-60"
                >
                  {busy ? "Saving…" : "Save article"}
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
          <h2 className="font-display text-xl text-ink-950">News</h2>
          {canManage && !editing ? (
            <button
              type="button"
              onClick={startCreate}
              disabled={busy}
              className="rounded border border-ink-100 px-3 py-1.5 text-xs text-ink-700 transition-colors hover:bg-ink-100 disabled:opacity-60"
            >
              Create article
            </button>
          ) : null}
        </div>
      )}

      {!draft && !editing && status.kind === "saved" ? (
        <p role="status" className="text-sm text-gold-600">{status.message}</p>
      ) : null}

      {/* Edit panel */}
      {editing && canManage ? (
        <div className="rounded-lg border border-ink-100 bg-white p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl text-ink-950">Edit article</h2>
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
              <label className={LABEL}>Title (EN)</label>
              <div className="flex items-center gap-2">
                <input
                  className={INPUT}
                  value={draft?.title_en ?? ""}
                  onChange={(e) => setDraft(draft ? { ...draft, title_en: e.target.value } : null)}
                  disabled={!canManage}
                />
                <AIAssistButton
                  contentType="news"
                  currentText={draft?.title_en ?? ""}
                  locale="en"
                  onResult={(result) => setDraft((prev) => (prev ? { ...prev, title_en: result } : null))}
                  disabled={disabled || !canManage}
                />
              </div>
            </div>
            <div>
              <label className={LABEL}>Title (AR)</label>
              <div className="flex items-center gap-2">
                <input
                  className={INPUT}
                  dir="rtl"
                  value={draft?.title_ar ?? ""}
                  onChange={(e) => setDraft(draft ? { ...draft, title_ar: e.target.value } : null)}
                  disabled={!canManage}
                />
                <AIAssistButton
                  contentType="news"
                  currentText={draft?.title_ar ?? ""}
                  locale="ar"
                  onResult={(result) => setDraft((prev) => (prev ? { ...prev, title_ar: result } : null))}
                  disabled={disabled || !canManage}
                />
              </div>
            </div>
            <div>
              <label className={LABEL}>Slug</label>
              <input
                className={INPUT}
                value={draft?.slug ?? ""}
                onChange={(e) => setDraft(draft ? { ...draft, slug: e.target.value } : null)}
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
            <label className={LABEL}>Body (EN)</label>
            <div className="flex items-center gap-2">
              <textarea
                className={INPUT}
                rows={4}
                value={draft?.body_en ?? ""}
                onChange={(e) => setDraft(draft ? { ...draft, body_en: e.target.value } : null)}
                disabled={!canManage}
              />
              <AIAssistButton
                contentType="news"
                currentText={draft?.body_en ?? ""}
                locale="en"
                onResult={(result) => setDraft((prev) => (prev ? { ...prev, body_en: result } : null))}
                disabled={disabled || !canManage}
              />
            </div>
          </div>
          <div>
            <label className={LABEL}>Body (AR)</label>
            <div className="flex items-center gap-2">
              <textarea
                className={INPUT}
                rows={4}
                dir="rtl"
                value={draft?.body_ar ?? ""}
                onChange={(e) => setDraft(draft ? { ...draft, body_ar: e.target.value } : null)}
                disabled={!canManage}
              />
              <AIAssistButton
                contentType="news"
                currentText={draft?.body_ar ?? ""}
                locale="ar"
                onResult={(result) => setDraft((prev) => (prev ? { ...prev, body_ar: result } : null))}
                disabled={disabled || !canManage}
              />
            </div>
          </div>
          <div>
            <label className={LABEL}>Featured image URL</label>
            <input
              className={INPUT}
              value={draft?.featured_image_url ?? ""}
              onChange={(e) => setDraft(draft ? { ...draft, featured_image_url: e.target.value || null } : null)}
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
              {busy ? "Saving…" : "Save article"}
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
            {status.kind === "saved" ? (
              <p role="status" className="text-sm text-gold-600">{status.message}</p>
            ) : null}
            {status.kind === "error" ? (
              <p role="alert" className="text-sm text-gold-600">{status.message}</p>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
