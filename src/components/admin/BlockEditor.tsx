"use client";

import { useState, type FormEvent } from "react";

import type {
  ContentBlock,
  ContentBlockUpdateResponse,
} from "@/lib/admin/types";
import { RichTextEditor } from "@/components/admin/RichTextEditor";
import { ImageUploader } from "@/components/admin/ImageUploader";
import { VersionsPanel } from "@/components/admin/VersionsPanel";

const INPUT =
  "w-full rounded border border-ink-100 bg-paper px-3 py-2 text-sm text-ink-900 focus:border-gold-600 focus:outline-none disabled:opacity-60";
const LABEL = "mb-1 block text-xs font-medium tracking-label text-ink-500";

const LOCALES = ["en", "ar"] as const;
const STATUSES = ["draft", "published"] as const;

function newBlock(): ContentBlock {
  return {
    id: "",
    block_type: "hero",
    entity_id: "",
    locale: "en",
    content: { type: "doc", content: [] },
    status: "draft",
    updated_by: null,
    updated_at: "",
    published_at: null,
  };
}

type Status =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved"; message: string }
  | { kind: "error"; message: string };

interface BlockEditorProps {
  canEdit: boolean;
  canPublish: boolean;
}

export function BlockEditor({
  canEdit,
  canPublish,
}: BlockEditorProps) {
  const [editing, setEditing] = useState<ContentBlock | null>(null);
  const [draft, setDraft] = useState<ContentBlock | null>(null);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  function startCreate() {
    setDraft(newBlock());
    setStatus({ kind: "idle" });
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    setStatus({ kind: "saving" });
    try {
      const res = await fetch(
        draft.id ? `/api/v1/content/${draft.id}` : "/api/v1/content",
        {
          method: draft.id ? "PUT" : "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            block_type: draft.block_type,
            locale: draft.locale,
            entity_id: draft.entity_id,
            content: draft.content,
            status: canPublish ? draft.status : "draft",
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
            typeof data?.detail === "string"
              ? data.detail
              : "Save failed",
        });
        return;
      }
      const body = (await res.json()) as ContentBlockUpdateResponse;
      setStatus({
        kind: "saved",
        message: `Saved ${body.updated_fields.join(", ")}`,
      });
      window.location.reload();
    } catch {
      setStatus({
        kind: "error",
        message: "Cannot reach the admin API — is the backend running?",
      });
    }
  }

  const busy = status.kind === "saving";
  const imageValue =
    draft && typeof draft.content === "object" && draft.content !== null
      ? (draft.content as Record<string, unknown>).image
      : null;

  return (
    <div className="rounded-lg border border-ink-100 bg-white p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl text-ink-950">
          {editing ? "Edit block" : "Add block"}
        </h2>
        {!editing && canEdit ? (
          <button
            type="button"
            onClick={startCreate}
            disabled={busy || !canEdit}
            className="rounded border border-ink-100 px-3 py-1.5 text-xs text-ink-700 transition-colors hover:bg-ink-100 disabled:opacity-60"
          >
            Add block
          </button>
        ) : null}
      </div>

      {draft ? (
        <form onSubmit={save} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className={LABEL}>Block type</label>
              <input
                className={INPUT}
                value={draft.block_type}
                onChange={(e) =>
                  setDraft({ ...draft, block_type: e.target.value })
                }
                placeholder="hero"
              />
            </div>
            <div>
              <label className={LABEL}>Entity ID (empty = singleton)</label>
              <input
                className={INPUT}
                value={draft.entity_id}
                onChange={(e) =>
                  setDraft({ ...draft, entity_id: e.target.value })
                }
              />
            </div>
            <div>
              <label className={LABEL}>Locale</label>
              <select
                className={INPUT}
                value={draft.locale}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    locale: e.target.value as "en" | "ar",
                  })
                }
              >
                {LOCALES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            {canPublish ? (
              <div>
                <label className={LABEL}>Status</label>
                <select
                  className={INPUT}
                  value={draft.status}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      status: e.target.value as "draft" | "published",
                    })
                  }
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="flex items-end">
                <span className="text-xs text-ink-500">
                  Status: draft (publish needs editor+)
                </span>
              </div>
            )}
          </div>

          <div>
            <label className={LABEL}>Body (rich text)</label>
            <RichTextEditor
              value={draft.content}
              onChange={(content) =>
                setDraft({ ...draft, content })
              }
              placeholder="Write the block body…"
            />
          </div>

          <div>
            <label className={LABEL}>Image</label>
            <ImageUploader
              value={typeof imageValue === "string" ? imageValue : null}
              onChange={(url) => {
                if (!draft) return;
                const content = {
                  ...(draft.content as Record<string, unknown>),
                  image: url,
                };
                setDraft({ ...draft, content });
              }}
              disabled={!canEdit}
            />
          </div>

          {!canEdit ? (
            <p className="rounded border border-ink-100 bg-white px-4 py-3 text-sm text-ink-500">
              Your role can view blocks but not change them.
            </p>
          ) : null}

          <div className="flex items-center gap-4 pt-4 border-t border-ink-100">
            <button
              type="submit"
              disabled={busy || !canEdit}
              className="rounded bg-ink-950 px-5 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-ink-700 disabled:opacity-60"
            >
              {busy ? "Saving…" : "Save block"}
            </button>
            <button
              type="button"
              onClick={() => {
                setDraft(null);
                setEditing(null);
              }}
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

      {/* Versions panel when editing an existing block */}
      {editing && canEdit && draft?.id ? (
        <VersionsPanel
          blockId={editing.id}
          onRestored={() => {
            setEditing(null);
            setDraft(null);
            window.location.reload();
          }}
          canManage={canEdit}
        />
      ) : null}
    </div>
  );
}
