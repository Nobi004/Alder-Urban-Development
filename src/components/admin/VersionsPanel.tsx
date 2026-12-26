"use client";

import { useState, useEffect } from "react";

import { readError } from "@/lib/admin/errors";
import type { ContentVersion } from "@/lib/admin/types";

type Status =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved"; message: string }
  | { kind: "error"; message: string };

interface VersionsProps {
  blockId: string;
  onRestored: () => void;
  canManage: boolean;
}

export function VersionsPanel({
  blockId,
  onRestored,
  canManage,
}: VersionsProps) {
  const [versions, setVersions] = useState<ContentVersion[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  const busy = status.kind === "saving";

  useEffect(() => {
    let stale = false;
    (async () => {
      let found: ContentVersion[] = [];
      let error: string | null = null;
      try {
        const res = await fetch(`/api/v1/content/${blockId}/versions`);
        if (res.ok) {
          found = ((await res.json()) as { versions: ContentVersion[] }).versions;
        } else if (res.status === 403) {
          error = "Version history is restricted to super admins.";
        } else {
          error = await readError(res, "Could not load the version history");
        }
      } catch {
        error = "Cannot reach the admin API — is the backend running?";
      }
      if (stale) return;
      setVersions(found);
      setLoadError(error);
      setLoading(false);
    })();
    return () => {
      stale = true;
    };
  }, [blockId]);

  async function restoreVersion(versionNumber: number) {
    if (!canManage) return;
    if (
      !window.confirm(
        `Restore this version? The current state will be saved as a new version first.`,
      )
    )
      return;
    setStatus({ kind: "saving" });
    try {
      const res = await fetch(
        `/api/v1/content/${blockId}/versions/${versionNumber}/restore`,
        { method: "POST" },
      );
      if (!res.ok) {
        setStatus({ kind: "error", message: await readError(res, "Restore failed") });
        return;
      }
      setStatus({ kind: "saved", message: "Version restored" });
      onRestored();
    } catch {
      setStatus({
        kind: "error",
        message: "Cannot reach the admin API — is the backend running?",
      });
    }
  }

  if (versions.length === 0) {
    return (
      <div className="rounded-lg border border-ink-100 bg-white p-6 space-y-4">
        <h3 className="font-display text-lg text-ink-950">Versions</h3>
        {loadError ? (
          <p role="alert" className="text-sm text-gold-600">{loadError}</p>
        ) : (
          <p className="text-xs text-ink-500">
            {loading
              ? "Loading versions…"
              : "No versions yet. Edit this block to create version history."}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-ink-100 bg-white p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-lg text-ink-950">Version history</h3>
        <span className="text-xs tracking-label text-ink-500">
          {versions.length} version{versions.length === 1 ? "" : "s"}
        </span>
      </div>

      <div className="overflow-x-auto rounded-lg border border-ink-100 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink-100 text-xs tracking-label text-ink-500">
            <tr>
              <th className="px-4 py-3 font-medium">Version</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Created</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {versions.map((v) => (
              <tr
                key={v.id}
                className="border-b border-ink-100/60 align-top last:border-0"
              >
                <td className="px-4 py-2.5 font-mono text-xs text-ink-500">
                  #{v.version_number}
                </td>
                <td className="px-4 py-2.5">
                  <span
                    className={`rounded border px-1.5 py-0.5 text-[10px] tracking-label ${
                      v.status === "published"
                        ? "border-gold-600 text-gold-600"
                        : "border-ink-300 text-ink-700"
                    }`}
                  >
                    {v.status}
                  </span>
                </td>
                <td className="px-4 py-2.5 font-mono text-xs text-ink-500">
                  {v.created_at.slice(0, 16).replace("T", " ")}
                </td>
                <td className="px-4 py-2.5 text-right">
                  <button
                    type="button"
                    onClick={() => restoreVersion(v.version_number)}
                    disabled={busy || !canManage}
                    className="rounded border border-ink-100 px-3 py-1 text-xs text-ink-700 hover:bg-ink-100 disabled:opacity-60"
                  >
                    Restore
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {status.kind === "saved" ? (
        <p role="status" className="text-sm text-gold-600">{status.message}</p>
      ) : null}
      {status.kind === "error" ? (
        <p role="alert" className="text-sm text-gold-600">{status.message}</p>
      ) : null}
    </div>
  );
}
