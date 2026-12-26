"use client";

import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect } from "react";

/**
 * Controlled rich-text editor backed by TipTap (starter-kit + link).
 *
 * Usage:
 *   <RichTextEditor
 *     value={form.content}
 *     onChange={setContent}
 *     placeholder="Write the hero copy…"
 *   />
 *
 * `value` is the single source of truth (a ProseMirror JSON doc). External
 * updates re-apply via setContent when ready; user edits flow out through
 * `onChange` on every transaction.
 */
interface RichTextEditorProps {
  value: unknown;
  onChange: (content: unknown) => void;
  placeholder?: string;
}

export function RichTextEditor({
  value,
  onChange,
  placeholder = "Type your content…",
}: RichTextEditorProps) {

  const editor = useEditor({
    // Brings the link extension with it.
    extensions: [StarterKit],
    editorProps: {
      attributes: {
        class: "prose prose-sm max-w-none focus:outline-none min-h-[200px]",
      },
    },
    content: value || { type: "doc", content: [] },
    onUpdate: ({ editor }) => {
      const json = editor.getJSON();
      if (JSON.stringify(json) !== JSON.stringify(value || {})) {
        onChange(json);
      }
    },
    immediatelyRender: false,
  });

  useEffect(() => {
    if (!editor) return;
    if (JSON.stringify(editor.getJSON()) !== JSON.stringify(value || {})) {
      try {
        editor.commands.setContent(value || { type: "doc", content: [] });
      } catch {
        // Swallowed — the caller's value may be invalid ProseMirror JSON.
      }
    }
  }, [value, editor]);

  // There is no editor yet while the page is drawn on the server.
  const doc = editor?.getJSON();
  const isEmpty =
    !doc ||
    doc.content?.length === 0 ||
    (doc.content?.[0]?.type === "paragraph" && !doc.content?.[0]?.content);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs tracking-label text-ink-500">Rich text</span>
        {isEmpty ? (
          <span className="text-xs text-gold-600">(empty)</span>
        ) : null}
      </div>
      <EditorContent editor={editor} className="border border-ink-100 rounded p-3" />
      {placeholder && isEmpty && (
        <p className="text-[11px] text-ink-300 italic">{placeholder}</p>
      )}
    </div>
  );
}
