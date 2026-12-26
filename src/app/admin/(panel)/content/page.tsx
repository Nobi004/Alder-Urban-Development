import Link from "next/link";

import { AdminApiError, adminFetch } from "@/lib/admin/api";
import { getCurrentAdmin } from "@/lib/admin/session";
import type { ContentBlock } from "@/lib/admin/types";
import { BlockEditor } from "@/components/admin/BlockEditor";
import { SessionExpired } from "@/components/admin/SessionExpired";

export const instant = false;

export const metadata = { title: "Content blocks" };

/**
 * Server component: lists every content block (free-form type × locale ×
 * entity_id) and hands the create/edit form to a client component.
 */
export default async function ContentPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string | string[] }>;
}) {
  const { edit } = await searchParams;
  const user = await getCurrentAdmin();
  if (!user) return <SessionExpired />;

  let blocks: ContentBlock[] = [];
  let error: string | null = null;
  try {
    blocks = await adminFetch<ContentBlock[]>("/content");
  } catch (e) {
    error =
      e instanceof AdminApiError
        ? e.message
        : "Could not load content blocks — is the backend running?";
  }

  // `?edit=<id>` opens that row in the editor; the key remounts it per row.
  const editing = blocks.find((row) => row.id === edit) ?? null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-ink-950">Content blocks</h1>
        <p className="mt-1 max-w-3xl text-sm text-ink-500">
          One block per type · entity · locale (e.g. hero + empty + en). Draft
          blocks are invisible on the public site until published.
        </p>
      </div>

      {error ? (
        <p role="alert" className="rounded border border-gold-600/40 bg-white px-4 py-3 text-sm text-gold-600">
          {error}
        </p>
      ) : null}

      <BlockEditor
        key={editing?.id ?? "new"}
        initialEditing={editing}
        canEdit={user.role !== "viewer"}
        canPublish={
          user.role === "super_admin" || user.role === "editor"
        }
      />

      <h2 className="font-display text-2xl text-ink-950">All blocks</h2>
      <div className="overflow-x-auto rounded-lg border border-ink-100 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink-100 text-xs tracking-label text-ink-500">
            <tr>
              <th className="px-4 py-3 font-medium">Type</th>
              <th className="px-4 py-3 font-medium">Entity</th>
              <th className="px-4 py-3 font-medium">Locale</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Updated</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {blocks.map((block) => (
              <tr
                key={block.id}
                className="border-b border-ink-100/60 align-top last:border-0"
              >
                <td className="px-4 py-2.5 font-mono text-xs text-ink-500">
                  {block.block_type}
                </td>
                <td className="px-4 py-2.5 text-ink-700">
                  {block.entity_id || "(singleton)"}
                </td>
                <td className="px-4 py-2.5 text-ink-700">{block.locale}</td>
                <td className="px-4 py-2.5">
                  <span
                    className={`rounded border px-1.5 py-0.5 text-[10px] tracking-label ${
                      block.status === "published"
                        ? "border-gold-600 text-gold-600"
                        : "border-ink-300 text-ink-700"
                    }`}
                  >
                    {block.status}
                  </span>
                </td>
                <td className="px-4 py-2.5 font-mono text-xs text-ink-500">
                  {block.updated_at.slice(0, 16).replace("T", " ")}
                </td>
                <td className="px-4 py-2.5 text-right">
                  <Link
                    href={`/admin/content?edit=${block.id}`}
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
