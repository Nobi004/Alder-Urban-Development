"use client";

import { useState, type FormEvent } from "react";

import type { SettingsUpdateResponse, SiteSetting } from "@/lib/admin/types";

type Status =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved"; message: string }
  | { kind: "error"; message: string };

const SOCIAL_KEYS = ["linkedin", "instagram", "youtube", "x"] as const;

const INPUT =
  "w-full rounded border border-ink-100 bg-paper px-3 py-2 text-sm text-ink-900 focus:border-gold-600 focus:outline-none disabled:opacity-60";
const LABEL = "mb-1 block text-xs font-medium tracking-label text-ink-500";

export function SettingsForm({
  initial,
  canEdit,
}: {
  initial: SiteSetting;
  canEdit: boolean;
}) {
  const [form, setForm] = useState<SiteSetting>(initial);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  function set<K extends keyof SiteSetting>(key: K, value: SiteSetting[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus({ kind: "saving" });
    try {
      const res = await fetch("/api/v1/settings/site", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(form),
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
      const data = (await res.json()) as SettingsUpdateResponse;
      setStatus({
        kind: "saved",
        message:
          data.updated_fields.length > 0
            ? `Saved ${data.updated_fields.length} field(s): ${data.updated_fields.join(", ")}`
            : "No changes to save.",
      });
      setForm(data.setting);
    } catch {
      setStatus({
        kind: "error",
        message: "Cannot reach the admin API — is the backend running?",
      });
    }
  }

  const busy = status.kind === "saving";

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <fieldset disabled={!canEdit} className="space-y-6">
        <section className="rounded-lg border border-ink-100 bg-white p-6">
          <h2 className="font-display text-xl text-ink-950">Logos</h2>
          <p className="mb-4 mt-1 text-sm text-ink-500">
            Path or URL of the brand mark used in each language.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="logo_en" className={LABEL}>
                Logo (EN)
              </label>
              <input
                id="logo_en"
                className={INPUT}
                value={form.logo_en ?? ""}
                onChange={(e) => set("logo_en", e.target.value || null)}
                placeholder="/brand/alder-logo.svg"
              />
            </div>
            <div>
              <label htmlFor="logo_ar" className={LABEL}>
                Logo (AR)
              </label>
              <input
                id="logo_ar"
                className={INPUT}
                value={form.logo_ar ?? ""}
                onChange={(e) => set("logo_ar", e.target.value || null)}
                placeholder="/brand/alder-logo-ar.svg"
              />
            </div>
            <div>
              <label htmlFor="favicon" className={LABEL}>
                Favicon
              </label>
              <input
                id="favicon"
                className={INPUT}
                value={form.favicon ?? ""}
                onChange={(e) => set("favicon", e.target.value || null)}
                placeholder="/favicon.ico"
              />
            </div>
          </div>
        </section>

        <section className="rounded-lg border border-ink-100 bg-white p-6">
          <h2 className="font-display text-xl text-ink-950">Footer</h2>
          <p className="mb-4 mt-1 text-sm text-ink-500">
            Copyright line rendered at the bottom of every public page.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="footer_en" className={LABEL}>
                Copyright (EN)
              </label>
              <textarea
                id="footer_en"
                rows={3}
                className={INPUT}
                value={form.footer_copyright_en ?? ""}
                onChange={(e) =>
                  set("footer_copyright_en", e.target.value || null)
                }
                placeholder="© 2026 Alder Urban Development"
              />
            </div>
            <div>
              <label htmlFor="footer_ar" className={LABEL}>
                Copyright (AR)
              </label>
              <textarea
                id="footer_ar"
                rows={3}
                dir="rtl"
                className={INPUT}
                value={form.footer_copyright_ar ?? ""}
                onChange={(e) =>
                  set("footer_copyright_ar", e.target.value || null)
                }
                placeholder="© 2026 ألدر للتطوير الحضري"
              />
            </div>
          </div>
        </section>

        <section className="rounded-lg border border-ink-100 bg-white p-6">
          <h2 className="font-display text-xl text-ink-950">
            Social &amp; analytics
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {SOCIAL_KEYS.map((key) => (
              <div key={key}>
                <label htmlFor={`social_${key}`} className={LABEL}>
                  {key === "x" ? "X (Twitter)" : key}
                </label>
                <input
                  id={`social_${key}`}
                  className={INPUT}
                  value={form.social_links[key] ?? ""}
                  onChange={(e) =>
                    set("social_links", {
                      ...form.social_links,
                      [key]: e.target.value,
                    })
                  }
                  placeholder="https://…"
                />
              </div>
            ))}
            <div>
              <label htmlFor="ga4" className={LABEL}>
                GA4 measurement ID
              </label>
              <input
                id="ga4"
                className={INPUT}
                value={form.ga4_measurement_id ?? ""}
                onChange={(e) => set("ga4_measurement_id", e.target.value || null)}
                placeholder="G-XXXXXXXXXX"
              />
            </div>
          </div>
        </section>

        {!canEdit ? (
          <p className="rounded border border-ink-100 bg-white px-4 py-3 text-sm text-ink-500">
            Your role can view these settings but not change them.
          </p>
        ) : null}
      </fieldset>

      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={busy || !canEdit}
          className="rounded bg-ink-950 px-5 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-ink-700 disabled:opacity-60"
        >
          {busy ? "Saving…" : "Save changes"}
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
  );
}
