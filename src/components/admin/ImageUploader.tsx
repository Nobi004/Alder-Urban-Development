"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import { IMAGE_ACCEPT } from "@/lib/admin/constants";
import { readError } from "@/lib/admin/errors";

/**
 * Drag-and-drop (or click) image uploader. POSTs the file to
 * `POST /api/v1/uploads` (same origin, cookie forwarded by the browser),
 * then reports the public `/media/*` URL back through `onChange`.
 *
 * Every upload is audited by FastAPI (action='upload'), so the trail shows
 * who added which asset and when.
 */
interface ImageUploaderProps {
  value: string | null;
  onChange: (url: string | null) => void;
  accept?: string;
  disabled?: boolean;
}

export function ImageUploader({
  value,
  onChange,
  accept = IMAGE_ACCEPT,
  disabled = false,
}: ImageUploaderProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  // An upload that ends after the form closed must not reach the next record.
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  async function upload(file: File) {
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);

      const res = await fetch("/api/v1/uploads", {
        method: "POST",
        body: form,
        // Do NOT set content-type — the browser sets the multipart boundary.
      });
      if (!res.ok) {
        setError(await readError(res, `Upload failed (${res.status})`));
        return;
      }
      const body = (await res.json()) as { url: string };
      if (!mounted.current) return;
      onChange(body.url);
      setPreview(body.url);
    } catch {
      setError("Cannot reach the admin API — is the backend running?");
    } finally {
      setBusy(false);
    }
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    const files = event.dataTransfer.files;
    if (files && files.length > 0) upload(files[0]);
  }

  function handleInput(event: React.ChangeEvent<HTMLInputElement>) {
    const files = event.target.files;
    if (files && files.length > 0) upload(files[0]);
  }

  return (
    <div className="space-y-2">
      <div
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={(e) => e.preventDefault()}
        onDrop={handleDrop}
        className={`rounded-lg border-2 border-dashed p-4 text-center transition-colors ${
          disabled || busy
            ? "border-ink-200 bg-paper/50 text-ink-400"
            : "border-ink-300 bg-white hover:border-gold-600 hover:text-gold-600"
        }`}
      >
        <input
          id="file-input"
          type="file"
          accept={accept}
          disabled={disabled || busy}
          className="sr-only"
          onChange={handleInput}
        />
        <label
          htmlFor="file-input"
          className="inline-block cursor-pointer"
          aria-label="Choose image"
        >
          {busy ? "Uploading…" : value ? "Replace image" : "Choose image"}
        </label>
        <p className="text-[11px] text-ink-400 mt-1">
          PNG · JPG · WebP · GIF · AVIF · ICO (max 10 MB)
        </p>
      </div>

      {preview ? (
        <div className="flex items-center gap-3">
          <Image
            src={preview}
            alt="Preview"
            width={128}
            height={128}
            className="rounded border border-ink-100 object-cover"
          />
          <button
            type="button"
            onClick={() => {
              onChange(null);
              setPreview(null);
            }}
            className="rounded border border-ink-100 px-3 py-1 text-xs text-ink-700 transition-colors hover:bg-ink-100"
          >
            Remove
          </button>
        </div>
      ) : null}

      {error ? (
        <p className="rounded border border-gold-600 bg-white px-3 py-2 text-sm text-gold-600">
          {error}
        </p>
      ) : null}
    </div>
  );
}
