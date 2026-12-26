"use client";

import { useRouter } from "next/navigation";
import { useState, type ChangeEvent, type FormEvent } from "react";

import { needsRepair, newBlockContent, toNamedFields } from "@/lib/admin/block-fields";
import { readError } from "@/lib/admin/errors";
import type {
  ContentBlock,
  ContentBlockUpdateResponse,
} from "@/lib/admin/types";
import { RichTextEditor } from "@/components/admin/RichTextEditor";
import { ImageUploader } from "@/components/admin/ImageUploader";
import { VersionsPanel } from "@/components/admin/VersionsPanel";

const INPUT =
  "w-full rounded border border-ink-100 bg-paper px-3 py-2 text-sm text-ink-900 focus:border-gold-600 focus:outline-none disabled:opacity-60";
const LIST_PATH = "/admin/content";
const LABEL = "mb-1 block text-xs font-medium tracking-label text-ink-500";

const LOCALES = ["en", "ar"] as const;
const STATUSES = ["draft", "published"] as const;

function newBlock(): ContentBlock {
  return {
    id: "",
    block_type: "hero",
    entity_id: "",
    locale: "en",
    content: newBlockContent("hero", ""),
    status: "draft",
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
  /** Row to open for editing (from `?edit=<id>` on the list page). */
  initialEditing?: ContentBlock | null;
  canEdit: boolean;
  canPublish: boolean;
}

/**
 * Raw JSON editor for structured blocks (hero, intro, sector scenes). Their
 * named fields are what the public site reads; the rich-text editor would
 * replace them with an empty document.
 */
function JsonField({
  value,
  onChange,
  disabled,
}: {
  value: Record<string, unknown>;
  onChange: (value: Record<string, unknown>) => void;
  disabled: boolean;
}) {
  const [text, setText] = useState(() => JSON.stringify(value, null, 2));

  function handleChange(event: ChangeEvent<HTMLTextAreaElement>) {
    const next = event.target.value;
    setText(next);
    try {
      const parsed: unknown = JSON.parse(next);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        event.target.setCustomValidity("");
        onChange(parsed as Record<string, unknown>);
        return;
      }
    } catch {
      // Reported through the field's validity below.
    }
    // Blocks the form submit until the text is a JSON object again.
    event.target.setCustomValidity("Enter a valid JSON object");
  }

  return (
    <>
      <label className={LABEL} htmlFor="block-json">
        Fields (JSON)
      </label>
      <textarea
        id="block-json"
        className={`${INPUT} font-mono`}
        rows={14}
        value={text}
        onChange={handleChange}
        disabled={disabled}
        spellCheck={false}
      />
    </>
  );
}

export function BlockEditor({
  canEdit,
  canPublish,
  initialEditing = null,
}: BlockEditorProps) {
  const [editing, setEditing] = useState<ContentBlock | null>(initialEditing);
  const [draft, setDraft] = useState<ContentBlock | null>(initialEditing);
  // Counts the times the content was replaced from outside its field, which
  // then starts again with the new content.
  const [contentKey, setContentKey] = useState(0);
  const router = useRouter();
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  function startCreate() {
    setDraft(newBlock());
    setStatus({ kind: "idle" });
  }

  /** Change the type or entity. A new block takes the fields that go with it. */
  function setScope(scope: Partial<Pick<ContentBlock, "block_type" | "entity_id">>) {
    if (!draft) return;
    const next = { ...draft, ...scope };
    if (!next.id) {
      const content = newBlockContent(
        next.block_type,
        next.entity_id,
        draft.content as Record<string, unknown>,
      );
      if (JSON.stringify(content) !== JSON.stringify(draft.content)) {
        next.content = content;
        setContentKey((key) => key + 1);
      }
    }
    setDraft(next);
  }

  function repair() {
    if (!draft) return;
    setDraft({
      ...draft,
      content: toNamedFields(
        draft.block_type,
        draft.entity_id,
        draft.content as Record<string, unknown>,
      ),
    });
    setContentKey((key) => key + 1);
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
            // Left out when the role cannot publish, so saving never unpublishes.
            ...(canPublish ? { status: draft.status } : {}),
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
        const body = (await res.json()) as ContentBlockUpdateResponse;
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
  // The image sits beside the rich-text document, which the editor would drop.
  const { image: imageValue, ...body } = (draft?.content ?? {}) as Record<
    string,
    unknown
  >;
  const isRichText = body.type === "doc";
  const wrongShape =
    draft !== null && needsRepair(draft.block_type, draft.entity_id, body);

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

      {!draft && !editing && status.kind === "saved" ? (
        <p role="status" className="text-sm text-gold-600">{status.message}</p>
      ) : null}

      {draft ? (
        <form onSubmit={save} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className={LABEL}>Block type</label>
              <input
                className={INPUT}
                value={draft.block_type}
                onChange={(e) => setScope({ block_type: e.target.value })}
                placeholder="hero"
              />
            </div>
            <div>
              <label className={LABEL}>Entity ID (empty = singleton)</label>
              <input
                className={INPUT}
                value={draft.entity_id}
                onChange={(e) => setScope({ entity_id: e.target.value })}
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
                  Status: {draft.status} (publish needs editor+)
                </span>
              </div>
            )}
          </div>

          <p className="text-xs text-ink-500">
            The homepage reads the types hero and intro (no entity ID) and
            sector_scene (entity ID food, hospitality or fuel). A field left
            empty shows the site&apos;s standard text.
          </p>

          {wrongShape ? (
            <div className="rounded border border-gold-600/40 bg-white px-4 py-3 text-sm text-gold-600">
              <p>
                The public site cannot read this block: its text is not in the
                fields that the type {draft.block_type} needs.
              </p>
              <button
                type="button"
                onClick={repair}
                disabled={busy || !canEdit}
                className="mt-2 rounded border border-gold-600 px-3 py-1.5 text-xs hover:bg-gold-50 disabled:opacity-60"
              >
                Move text to named fields
              </button>
              <p className="mt-2 text-xs text-ink-500">
                All text is kept; bold, links and other formatting are not.
                Check the fields, then save.
              </p>
            </div>
          ) : null}

          <div>
            {isRichText ? (
              <>
                <label className={LABEL}>Body (rich text)</label>
                <RichTextEditor
                  value={body}
                  onChange={(content) =>
                    setDraft({
                      ...draft,
                      content: {
                        ...(content as Record<string, unknown>),
                        ...(imageValue ? { image: imageValue } : {}),
                      },
                    })
                  }
                  placeholder="Write the block body…"
                />
              </>
            ) : (
              <JsonField
                key={contentKey}
                value={body}
                onChange={(content) =>
                  setDraft({
                    ...draft,
                    content: {
                      ...content,
                      ...(imageValue ? { image: imageValue } : {}),
                    },
                  })
                }
                disabled={!canEdit}
              />
            )}
          </div>

          <div>
            <label className={LABEL}>Image</label>
            <ImageUploader
              value={typeof imageValue === "string" ? imageValue : null}
              onChange={(url) => {
                // The upload takes a while: keep what was typed meanwhile.
                setDraft((prev) =>
                  prev
                    ? {
                        ...prev,
                        content: {
                          ...(prev.content as Record<string, unknown>),
                          image: url,
                        },
                      }
                    : prev,
                );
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

      {/* Versions panel when editing an existing block */}
      {editing && canEdit && draft?.id ? (
        <VersionsPanel
          blockId={editing.id}
          onRestored={() => done("Version restored")}
          canManage={canEdit}
        />
      ) : null}
    </div>
  );
}
