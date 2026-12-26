"use client";

import { useState, type FormEvent } from "react";

import type { Legal, LegalUpdateResponse } from "@/lib/admin/types";

const INPUT =
  "w-full rounded border border-ink-100 bg-paper px-3 py-2 text-sm text-ink-900 focus:border-gold-600 focus:outline-none disabled:opacity-60";
const LABEL = "mb-1 block text-xs font-medium tracking-label text-ink-500";

const PAGE_TYPES = [
  { key: "privacy", label: "Privacy Policy" },
  { key: "terms", label: "Terms of Service" },
] as const;

type Status =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved"; message: string }
  | { kind: "error"; message: string };

interface LegalEditorProps {
  pages: Legal[];
  canManage: boolean;
}

export function LegalEditor({
  pages,
  canManage,
}: LegalEditorProps) {
  const [drafts, setDrafts] = useState<Record<string, Legal | null>>(
    Object.fromEntries(PAGE_TYPES.map((pt) => [pt.key, null])),
  );
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  const busy = status.kind === "saving";

  // Initialize drafts from fetched pages
  const [initialized, setInitialized] = useState(false);
  if (!initialized && pages.length > 0) {
    for (const page of pages) {
      setDrafts((prev) => ({ ...prev, [page.page_type]: page }));
    }
    setInitialized(true);
  }

  async function handleSave(pageType: string, event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const draft = drafts[pageType];
    if (!draft) return;
    setStatus({ kind: "saving" });
    try {
      const res = await fetch(`/api/v1/legal/${pageType}`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title_en: draft.title_en,
          title_ar: draft.title_ar,
          body_en: draft.body_en,
          body_ar: draft.body_ar,
        }),
      });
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
      const body = (await res.json()) as LegalUpdateResponse;
      setDrafts((prev) => ({ ...prev, [pageType]: body.legal }));
      setStatus({ kind: "saved", message: `Saved ${body.updated_fields.join(", ")}` });
    } catch {
      setStatus({
        kind: "error",
        message: "Cannot reach the admin API — is the backend running?",
      });
    }
  }

  return (
    <div className="space-y-6">
      {PAGE_TYPES.map((pt) => (
        <div
          key={pt.key}
          className="rounded-lg border border-ink-100 bg-white p-6 space-y-6"
        >
          <h2 className="font-display text-xl text-ink-950">{pt.label}</h2>
          <p className="text-sm text-ink-500">
            Bilingual (EN/AR) legal page.
          </p>

          <form
            onSubmit={(e) => handleSave(pt.key, e)}
            className="space-y-6"
          >
            <div>
              <label className={LABEL}>Title (EN)</label>
              <input
                className={INPUT}
                value={drafts[pt.key]?.title_en ?? ""}
                onChange={(e) =>
                  setDrafts((prev) => ({
                    ...prev,
                    [pt.key]: {
                      ...prev[pt.key]!,
                      title_en: e.target.value || "",
                    },
                  }))
                }
                disabled={!canManage}
              />
            </div>
            <div>
              <label className={LABEL}>Title (AR)</label>
              <input
                className={INPUT}
                dir="rtl"
                value={drafts[pt.key]?.title_ar ?? ""}
                onChange={(e) =>
                  setDrafts((prev) => ({
                    ...prev,
                    [pt.key]: {
                      ...prev[pt.key]!,
                      title_ar: e.target.value || "",
                    },
                  }))
                }
                disabled={!canManage}
              />
            </div>
            <div>
              <label className={LABEL}>Body (EN)</label>
              <p className="mb-1 text-xs text-ink-500">
                Leave an empty line between paragraphs. Start a line with ## for a heading, or
                with - for a list item. Saving puts the text on the public site.
              </p>
              <textarea
                className={INPUT}
                rows={6}
                value={drafts[pt.key]?.body_en ?? ""}
                onChange={(e) =>
                  setDrafts((prev) => ({
                    ...prev,
                    [pt.key]: {
                      ...prev[pt.key]!,
                      body_en: e.target.value || "",
                    },
                  }))
                }
                disabled={!canManage}
              />
            </div>
            <div>
              <label className={LABEL}>Body (AR)</label>
              <textarea
                className={INPUT}
                rows={6}
                dir="rtl"
                value={drafts[pt.key]?.body_ar ?? ""}
                onChange={(e) =>
                  setDrafts((prev) => ({
                    ...prev,
                    [pt.key]: {
                      ...prev[pt.key]!,
                      body_ar: e.target.value || "",
                    },
                  }))
                }
                disabled={!canManage}
              />
            </div>

            <div className="flex items-center gap-4 pt-4 border-t border-ink-100">
              <button
                type="submit"
                disabled={busy || !canManage}
                className="rounded bg-ink-950 px-5 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-ink-700 disabled:opacity-60"
              >
                {busy ? "Saving…" : `Save ${pt.label}`}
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
        </div>
      ))}
    </div>
  );
}
