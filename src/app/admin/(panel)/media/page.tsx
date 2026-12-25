import Image from "next/image";
import Link from "next/link";

import { AdminApiError, adminFetch } from "@/lib/admin/api";
import { getCurrentAdmin } from "@/lib/admin/session";
import type { Media } from "@/lib/admin/types";
import { MediaEditor } from "@/components/admin/MediaEditor";
import { SessionExpired } from "@/components/admin/SessionExpired";

export const instant = false;

export const metadata = { title: "Media library" };

/**
 * Server component: lists media assets (newest first) and hands the
 * edit/delete actions to a client component.
 */
export default async function MediaPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string | string[] }>;
}) {
  const { edit } = await searchParams;
  const user = await getCurrentAdmin();
  if (!user) return <SessionExpired />;

  let media: Media[] = [];
  let error: string | null = null;
  try {
    media = await adminFetch<Media[]>("/media");
  } catch (e) {
    error =
      e instanceof AdminApiError
        ? e.message
        : "Could not load media library — is the backend running?";
  }

  // `?edit=<id>` opens that row in the editor; the key remounts it per row.
  const editing = media.find((row) => row.id === edit) ?? null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-ink-950">Media library</h1>
        <p className="mt-1 max-w-3xl text-sm text-ink-500">
          Uploaded images and brand assets. Alt text is stored per language
          (EN/AR) and can be referenced from content blocks.
        </p>
      </div>

      {error ? (
        <p role="alert" className="rounded border border-gold-600/40 bg-white px-4 py-3 text-sm text-gold-600">
          {error}
        </p>
      ) : null}

      <MediaEditor
        key={editing?.id ?? "new"}
        initialEditing={editing}
        canEdit={user.role !== "viewer"}
        canDelete={
          user.role === "super_admin" || user.role === "editor"
        }
      />

      <h2 className="font-display text-2xl text-ink-950">All media</h2>
      <div className="overflow-x-auto rounded-lg border border-ink-100 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink-100 text-xs tracking-label text-ink-500">
            <tr>
              <th className="px-4 py-3 font-medium">Preview</th>
              <th className="px-4 py-3 font-medium">File</th>
              <th className="px-4 py-3 font-medium">Original</th>
              <th className="px-4 py-3 font-medium">Size</th>
              <th className="px-4 py-3 font-medium">Alt (EN)</th>
              <th className="px-4 py-3 font-medium">Alt (AR)</th>
              <th className="px-4 py-3 font-medium">Updated</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {media.map((m) => (
              <tr
                key={m.id}
                className="border-b border-ink-100/60 align-top last:border-0"
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <Image
                      src={m.url}
                      alt={m.alt_en ?? m.original_name}
                      width={64}
                      height={64}
                      className="rounded border border-ink-100 object-cover"
                    />
                    <span className="text-xs text-ink-500 uppercase">
                      {m.content_type?.split("/").pop() ?? ""}
                    </span>
                  </div>
                </td>
                <td className="px-4 py-2.5 font-mono text-xs text-ink-500 truncate max-w-32">
                  {m.filename}
                </td>
                <td className="px-4 py-2.5 text-ink-700 truncate max-w-40">
                  {m.original_name}
                </td>
                <td className="px-4 py-2.5 font-mono text-xs text-ink-500">
                  {(m.size / 1024).toFixed(1)} KB
                </td>
                <td className="px-4 py-2.5 text-ink-700 truncate max-w-32">
                  {m.alt_en ?? "—"}
                </td>
                <td className="px-4 py-2.5 text-ink-700 truncate max-w-32">
                  {m.alt_ar ?? "—"}
                </td>
                <td className="px-4 py-2.5 font-mono text-xs text-ink-500">
                  {m.updated_at.slice(0, 16).replace("T", " ")}
                </td>
                <td className="px-4 py-2.5 text-right">
                  <Link
                    href={`/admin/media?edit=${m.id}`}
                    className="text-gold-600 text-xs hover:underline"
                  >
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
