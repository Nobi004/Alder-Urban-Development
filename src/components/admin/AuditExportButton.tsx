"use client";

import { useState } from "react";

import { readError } from "@/lib/admin/errors";

/**
 * Client component that triggers a CSV export of the audit trail.
 * Only accessible to super admins (enforced by FastAPI).
 */
export function AuditExportButton() {
  const [status, setStatus] = useState<"idle" | "exporting" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  async function exportCsv() {
    setStatus("exporting");
    setError(null);
    try {
      const res = await fetch("/api/v1/audit/export");
      if (!res.ok) {
        setError(await readError(res, `Export failed (${res.status})`));
        setStatus("idle");
        return;
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "audit_export.csv";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      setStatus("done");
      setTimeout(() => setStatus("idle"), 2000);
    } catch {
      setError("Cannot reach the admin API — is the backend running?");
      setStatus("idle");
    }
  }

  return (
    <div className="flex items-center gap-4">
      <button
        type="button"
        onClick={exportCsv}
        disabled={status !== "idle"}
        className="rounded border border-ink-100 px-4 py-2 text-sm text-ink-700 hover:bg-ink-100 disabled:opacity-60"
      >
        {status === "exporting" ? "Exporting…" : status === "done" ? "Exported ✓" : "Export CSV"}
      </button>
      {error ? (
        <p role="alert" className="text-sm text-gold-600">{error}</p>
      ) : null}
    </div>
  );
}
