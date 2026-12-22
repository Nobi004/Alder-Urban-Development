"use client";

import { useState } from "react";

/**
 * Client component that triggers a CSV export of the audit trail.
 * Only accessible to super admins (enforced by FastAPI).
 */
export function AuditExportButton() {
  const [status, setStatus] = useState<"idle" | "exporting" | "done" | "error">(
    "idle",
  );

  async function exportCsv() {
    setStatus("exporting");
    try {
      const res = await fetch("/api/v1/audit/export");
      if (!res.ok) {
        setStatus("error");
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
      setStatus("error");
      setTimeout(() => setStatus("idle"), 2000);
    }
  }

  return (
    <button
      type="button"
      onClick={exportCsv}
      disabled={status !== "idle"}
      className="rounded border border-ink-100 px-4 py-2 text-sm text-ink-700 hover:bg-ink-100 disabled:opacity-60"
    >
      {status === "exporting" ? "Exporting…" : status === "done" ? "Exported ✓" : "Export CSV"}
    </button>
  );
}
