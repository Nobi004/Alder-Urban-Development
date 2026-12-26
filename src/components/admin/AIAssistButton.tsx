"use client";

import { useEffect, useRef, useState } from "react";

import { readError } from "@/lib/admin/errors";

const INPUT =
  "w-full rounded border border-ink-100 bg-paper px-3 py-2 text-sm text-ink-900 focus:border-gold-600 focus:outline-none disabled:opacity-60";
const LABEL = "mb-1 block text-xs font-medium tracking-label text-ink-500";

interface AIAssistDialogProps {
  open: boolean;
  onClose: () => void;
  onResult: (result: string) => void;
  contentType: "nav" | "content" | "news" | "careers";
  currentText: string;
  locale: "en" | "ar";
  disabled?: boolean;
}

export function AIAssistDialog({
  open,
  onClose,
  onResult,
  contentType,
  currentText,
  locale,
  disabled = false,
}: AIAssistDialogProps) {
  const [instruction, setInstruction] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The answer still being waited for. Closing the dialog, or the form around
  // it (another record is opened), drops it.
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);

  function close() {
    pending.current?.abort();
    pending.current = null;
    setBusy(false);
    setError(null);
    onClose();
  }

  async function generate() {
    if (!instruction.trim()) return;
    const request = new AbortController();
    pending.current = request;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/ai/assist", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          block_type: contentType,
          locale,
          current_content: currentText,
          instruction,
        }),
        signal: request.signal,
      });
      if (!res.ok) {
        const message = await readError(res, "AI generation failed");
        if (!request.signal.aborted) setError(message);
        return;
      }
      const body = (await res.json()) as { result: string };
      if (request.signal.aborted) return;
      onResult(body.result);
      onClose();
    } catch {
      if (request.signal.aborted) return;
      setError("Cannot reach the admin API — is the backend running?");
    } finally {
      if (!request.signal.aborted) setBusy(false);
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={close} />
      <div className="relative bg-white rounded-lg border border-ink-100 p-6 w-full max-w-2xl shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xl text-ink-950">AI Assist</h2>
          <button
            type="button"
            onClick={close}
            className="text-xs text-ink-500 hover:text-ink-900"
          >
            ✕
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className={LABEL}>Instruction</label>
            <textarea
              className={INPUT}
              rows={3}
              value={instruction}
              onChange={(e) => setInstruction(e.target.value)}
              placeholder="e.g. Make this more professional / Rewrite in a more editorial tone"
              disabled={disabled || busy}
            />
          </div>

          <div className="flex items-end gap-3">
            <button
              type="button"
              onClick={generate}
              disabled={busy || !instruction.trim() || disabled}
              className="rounded bg-ink-950 px-5 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-ink-700 disabled:opacity-60"
            >
              {busy ? "Generating…" : "Generate"}
            </button>
            <button
              type="button"
              onClick={close}
              className="rounded border border-ink-100 px-4 py-2 text-sm text-ink-700 hover:bg-ink-50 disabled:opacity-60"
            >
              Cancel
            </button>
          </div>
        </div>

        {error ? (
          <p role="alert" className="text-sm text-gold-600">{error}</p>
        ) : null}
      </div>
    </div>
  );
}

export interface AIAssistButtonProps {
  contentType: "nav" | "content" | "news" | "careers";
  currentText: string;
  locale: "en" | "ar";
  onResult: (result: string) => void;
  disabled?: boolean;
  label?: string;
}

export function AIAssistButton({
  contentType,
  currentText,
  locale,
  onResult,
  disabled = false,
  label = "AI Assist",
}: AIAssistButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={disabled}
        className="rounded border border-ink-100 px-3 py-1.5 text-xs text-ink-700 transition-colors hover:bg-ink-100 disabled:opacity-60"
      >
        {label}
      </button>
      <AIAssistDialog
        open={open}
        onClose={() => setOpen(false)}
        onResult={onResult}
        contentType={contentType}
        currentText={currentText}
        locale={locale}
        disabled={disabled}
      />
    </div>
  );
}
