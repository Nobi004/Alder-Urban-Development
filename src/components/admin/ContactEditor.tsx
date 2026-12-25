"use client";

import { useState, type FormEvent } from "react";

import type { Contact, ContactUpdateResponse } from "@/lib/admin/types";

const INPUT =
  "w-full rounded border border-ink-100 bg-paper px-3 py-2 text-sm text-ink-900 focus:border-gold-600 focus:outline-none disabled:opacity-60";
const LABEL = "mb-1 block text-xs font-medium tracking-label text-ink-500";

type Status =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved"; message: string }
  | { kind: "error"; message: string };

interface ContactEditorProps {
  initial: Contact | null;
  canManage: boolean;
}

export function ContactEditor({
  initial,
  canManage,
}: ContactEditorProps) {
  const [draft, setDraft] = useState<Contact | null>(initial);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  const busy = status.kind === "saving";

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    setStatus({ kind: "saving" });
    try {
      const res = await fetch("/api/v1/contact", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          address_en: draft.address_en,
          address_ar: draft.address_ar,
          phone: draft.phone || null,
          email: draft.email || null,
          map_url: draft.map_url || null,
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
      const body = (await res.json()) as ContactUpdateResponse;
      setStatus({ kind: "saved", message: `Saved ${body.updated_fields.join(", ")}` });
      setDraft(body.contact);
    } catch {
      setStatus({
        kind: "error",
        message: "Cannot reach the admin API — is the backend running?",
      });
    }
  }

  return (
    <div className="rounded-lg border border-ink-100 bg-white p-6 space-y-6">
      <h2 className="font-display text-xl text-ink-950">Contact information</h2>
      <p className="text-sm text-ink-500">
        Shown on the public contact page. Bilingual (EN/AR).
      </p>

      <form onSubmit={handleSave} className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-4">
          <div>
            <label className={LABEL}>Address (EN)</label>
            <textarea
              className={INPUT}
              rows={3}
              value={draft?.address_en ?? ""}
              onChange={(e) =>
                setDraft(draft ? { ...draft, address_en: e.target.value || "" } : null)
              }
              disabled={!canManage}
            />
          </div>
          <div>
            <label className={LABEL}>Address (AR)</label>
            <textarea
              className={INPUT}
              rows={3}
              dir="rtl"
              value={draft?.address_ar ?? ""}
              onChange={(e) =>
                setDraft(draft ? { ...draft, address_ar: e.target.value || "" } : null)
              }
              disabled={!canManage}
            />
          </div>
          <div>
            <label className={LABEL}>Phone</label>
            <input
              className={INPUT}
              value={draft?.phone ?? ""}
              onChange={(e) =>
                setDraft(draft ? { ...draft, phone: e.target.value || null } : null)
              }
              disabled={!canManage}
            />
          </div>
          <div>
            <label className={LABEL}>Email</label>
            <input
              className={INPUT}
              type="email"
              value={draft?.email ?? ""}
              onChange={(e) =>
                setDraft(draft ? { ...draft, email: e.target.value || null } : null)
              }
              disabled={!canManage}
            />
          </div>
          <div>
            <label className={LABEL}>Map URL</label>
            <input
              className={INPUT}
              type="url"
              value={draft?.map_url ?? ""}
              onChange={(e) =>
                setDraft(draft ? { ...draft, map_url: e.target.value || null } : null)
              }
              disabled={!canManage}
            />
          </div>
        </div>

        <div className="flex items-center gap-4 pt-4 border-t border-ink-100">
          <button
            type="submit"
            disabled={busy || !canManage}
            className="rounded bg-ink-950 px-5 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-ink-700 disabled:opacity-60"
          >
            {busy ? "Saving…" : "Save contact info"}
          </button>
          {status.kind === "saved" ? (
            <p role="status" className="text-sm text-gold-600">{status.message}</p>
          ) : null}
          {status.kind === "error" ? (
            <p role="alert" className="text-sm text-gold-600">{status.message}</p>
          ) : null}
        </div>
      </form>
    </div>
  );
}
