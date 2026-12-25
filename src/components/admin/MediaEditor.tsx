"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";

import type { Media, MediaUpdateResponse } from "@/lib/admin/types";

const INPUT =
  "w-full rounded border border-ink-100 bg-paper px-3 py-2 text-sm text-ink-900 focus:border-gold-600 focus:outline-none disabled:opacity-60";
const LIST_PATH = "/admin/media";
const LABEL = "mb-1 block text-xs font-medium tracking-label text-ink-500";

type Status =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved"; message: string }
  | { kind: "error"; message: string };

interface MediaEditorProps {
  canEdit: boolean;
  canDelete: boolean;
  /** Row to open for editing (from `?edit=<id>` on the list page). */
  initialEditing?: Media | null;
}

export function MediaEditor({
  canEdit,
  canDelete,
  initialEditing = null,
}: MediaEditorProps) {
  const [editing, setEditing] = useState<Media | null>(initialEditing);
  const [draft, setDraft] = useState<Media | null>(initialEditing);
  const router = useRouter();
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || !editing) return;
    setStatus({ kind: "saving" });
    try {
      const res = await fetch(`/api/v1/media/${editing.id}`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          alt_en: draft.alt_en,
          alt_ar: draft.alt_ar,
        }),
      });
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
      const body = (await res.json()) as MediaUpdateResponse;
      done(`Saved ${body.updated_fields.join(", ")}`);
    } catch {
      setStatus({
        kind: "error",
        message: "Cannot reach the admin API — is the backend running?",
      });
    }
  }

  async function handleUpload() {
    if (!canEdit) return;
    uploadInputRef.current?.click();
  }

  async function processUploadedFile(file: File) {
    setStatus({ kind: "saving" });
    const form = new FormData();
    form.append("file", file);
    try {
      const res = await fetch("/api/v1/uploads", {
        method: "POST",
        body: form,
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as {
          detail?: unknown;
        } | null;
        setStatus({
          kind: "error",
          message:
            typeof data?.detail === "string"
              ? data.detail
              : "Upload failed",
        });
        return;
      }
      done("Uploaded");
    } catch {
      setStatus({
        kind: "error",
        message: "Cannot reach the admin API — is the backend running?",
      });
    }
  }

  async function replaceFile() {
    if (!editing || !draft) return;
    // Replacement is a multipart upload, not JSON — the user picks a file
    // and we POST it to the /replace endpoint.
    const input = document.getElementById(
      `replace-input-${editing.id}`,
    ) as HTMLInputElement | null;
    const file = input?.files?.[0];
    if (!file) return;

    setStatus({ kind: "saving" });
    const form = new FormData();
    form.append("file", file);
    try {
      const res = await fetch(`/api/v1/media/${editing.id}/replace`, {
        method: "PUT",
        body: form,
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as {
          detail?: unknown;
        } | null;
        setStatus({
          kind: "error",
          message:
            typeof data?.detail === "string"
              ? data.detail
              : "Replace failed",
        });
        return;
      }
      done("File replaced");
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
          {editing ? "Edit media" : "Upload media"}
        </h2>
        {!editing && canEdit ? (
          <>
            <button
              type="button"
              onClick={handleUpload}
              disabled={busy || !canEdit}
              className="rounded border border-ink-100 px-3 py-1.5 text-xs text-ink-700 transition-colors hover:bg-ink-100 disabled:opacity-60"
            >
              Upload media
            </button>
            <input
              ref={uploadInputRef}
              id="media-upload-input"
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) processUploadedFile(file);
              }}
            />
          </>
        ) : null}
      </div>

      {draft ? (
        <form onSubmit={save} className="space-y-4">
          <div>
            <label className={LABEL}>Alt text (EN)</label>
            <input
              className={INPUT}
              value={draft.alt_en ?? ""}
              onChange={(e) =>
                setDraft({ ...draft, alt_en: e.target.value || null })
              }
              placeholder="Describe the image for screen readers"
              disabled={!canEdit}
            />
          </div>

          <div>
            <label className={LABEL}>Alt text (AR)</label>
            <input
              className={INPUT}
              dir="rtl"
              value={draft.alt_ar ?? ""}
              onChange={(e) =>
                setDraft({ ...draft, alt_ar: e.target.value || null })
              }
              placeholder="وصف الصورة لبرامج قراءة الشاشة"
              disabled={!canEdit}
            />
          </div>

          <div>
            <label className={LABEL}>Replace file</label>
            <input
              id={`replace-input-${editing?.id}`}
              type="file"
              accept="image/*"
              disabled={!canEdit}
              className={INPUT}
              onChange={() => replaceFile()}
            />
          </div>

          {!canEdit ? (
            <p className="rounded border border-ink-100 bg-white px-4 py-3 text-sm text-ink-500">
              Your role can view media but not change it.
            </p>
          ) : null}

          <div className="flex items-center gap-4 pt-4 border-t border-ink-100">
            <button
              type="submit"
              disabled={busy || !canEdit || !editing}
              className="rounded bg-ink-950 px-5 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-ink-700 disabled:opacity-60"
            >
              {busy ? "Saving…" : "Save alt text"}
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
            Deleting {draft?.original_name} removes the file from disk and
            the row from the media library. The deletion is audited.
          </p>
          <button
            type="button"
            onClick={async () => {
              if (
                !window.confirm(
                  `Delete "${draft?.original_name}"? This removes the file from disk.`,
                )
              )
                return;
              try {
                const res = await fetch(`/api/v1/media/${editing.id}`, {
                  method: "DELETE",
                });
                if (!res.ok) {
                  setStatus({ kind: "error", message: "Delete failed" });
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
            Delete media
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
