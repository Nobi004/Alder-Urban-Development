"use client";

import { useState, type FormEvent } from "react";

import { readError } from "@/lib/admin/errors";
import type { Contact, ContactUpdateResponse } from "@/lib/admin/types";

const INPUT =
  "w-full rounded border border-ink-100 bg-paper px-3 py-2 text-sm text-ink-900 focus:border-gold-600 focus:outline-none disabled:opacity-60";
const LABEL = "mb-1 block text-xs font-medium tracking-label text-ink-500";

type Status =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved"; message: string }
  | { kind: "error"; message: string };

/** The form: every field is text, and empty when nothing is saved. */
function toDraft(contact: Contact | null) {
  return {
    address_en: contact?.address_en ?? "",
    address_ar: contact?.address_ar ?? "",
    phone: contact?.phone ?? "",
    email: contact?.email ?? "",
    map_url: contact?.map_url ?? "",
  };
}

interface ContactEditorProps {
  initial: Contact | null;
  canManage: boolean;
}

export function ContactEditor({
  initial,
  canManage,
}: ContactEditorProps) {
  const [draft, setDraft] = useState(() => toDraft(initial));
  const [saved, setSaved] = useState(() => toDraft(initial));
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  const busy = status.kind === "saving";

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const address_en = draft.address_en.trim();
    const address_ar = draft.address_ar.trim();
    // The API takes no empty address, so clearing one cannot be saved.
    if ((!address_en && saved.address_en) || (!address_ar && saved.address_ar)) {
      setStatus({
        kind: "error",
        message: "A saved address can be changed but not removed",
      });
      return;
    }
    setStatus({ kind: "saving" });
    try {
      const res = await fetch("/api/v1/contact", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...(address_en ? { address_en } : {}),
          ...(address_ar ? { address_ar } : {}),
          phone: draft.phone.trim() || null,
          email: draft.email.trim() || null,
          map_url: draft.map_url.trim() || null,
        }),
      });
      if (!res.ok) {
        setStatus({ kind: "error", message: await readError(res, "Save failed") });
        return;
      }
      const body = (await res.json()) as ContactUpdateResponse;
      setStatus({
        kind: "saved",
        message:
          body.updated_fields.length > 0
            ? `Saved ${body.updated_fields.join(", ")}`
            : "No changes to save.",
      });
      setDraft(toDraft(body.contact));
      setSaved(toDraft(body.contact));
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
              value={draft.address_en}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, address_en: e.target.value }))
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
              value={draft.address_ar}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, address_ar: e.target.value }))
              }
              disabled={!canManage}
            />
          </div>
          <div>
            <label className={LABEL}>Phone</label>
            <input
              className={INPUT}
              value={draft.phone}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, phone: e.target.value }))
              }
              disabled={!canManage}
            />
          </div>
          <div>
            <label className={LABEL}>Email</label>
            <input
              className={INPUT}
              type="email"
              value={draft.email}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, email: e.target.value }))
              }
              disabled={!canManage}
            />
          </div>
          <div>
            <label className={LABEL}>Map URL</label>
            <input
              className={INPUT}
              type="url"
              value={draft.map_url}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, map_url: e.target.value }))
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
