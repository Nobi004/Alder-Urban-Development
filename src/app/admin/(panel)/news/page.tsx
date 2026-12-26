import Link from "next/link";

import { AdminApiError, adminFetch } from "@/lib/admin/api";
import { getCurrentAdmin } from "@/lib/admin/session";
import type { News } from "@/lib/admin/types";
import { NewsEditor } from "@/components/admin/NewsEditor";
import { SessionExpired } from "@/components/admin/SessionExpired";

export const instant = false;

export const metadata = { title: "News" };

/**
 * Server component: lists news articles (newest first) and hands the
 * create/edit form to a client component.
 */
export default async function NewsPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string | string[] }>;
}) {
  const { edit } = await searchParams;
  const user = await getCurrentAdmin();
  if (!user) return <SessionExpired />;

  let news: News[] = [];
  let error: string | null = null;
  try {
    news = await adminFetch<News[]>("/news");
  } catch (e) {
    error =
      e instanceof AdminApiError
        ? e.message
        : "Could not load news — is the backend running?";
  }

  // `?edit=<id>` opens that row in the editor; the key remounts it per row.
  const editing = news.find((row) => row.id === edit) ?? null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-ink-950">News</h1>
        <p className="mt-1 max-w-3xl text-sm text-ink-500">
          Press releases and announcements, bilingual (EN/AR). Published
          articles appear on the public news page.
        </p>
      </div>

      {error ? (
        <p role="alert" className="rounded border border-gold-600/40 bg-white px-4 py-3 text-sm text-gold-600">
          {error}
        </p>
      ) : null}

      <NewsEditor
        key={editing?.id ?? "new"}
        initialEditing={editing}
        canManage={user.role !== "viewer"}
      />

      <h2 className="font-display text-2xl text-ink-950">All news</h2>
      <div className="overflow-x-auto rounded-lg border border-ink-100 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink-100 text-xs tracking-label text-ink-500">
            <tr>
              <th className="px-4 py-3 font-medium">Title (EN)</th>
              <th className="px-4 py-3 font-medium">Title (AR)</th>
              <th className="px-4 py-3 font-medium">Slug</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Published</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {news.map((n) => (
              <tr
                key={n.id}
                className="border-b border-ink-100/60 align-top last:border-0"
              >
                <td className="px-4 py-2.5 text-ink-700">{n.title_en}</td>
                <td className="px-4 py-2.5 text-ink-700">{n.title_ar}</td>
                <td className="px-4 py-2.5 font-mono text-xs text-ink-500 truncate max-w-32">
                  {n.slug}
                </td>
                <td className="px-4 py-2.5">
                  <span
                    className={`rounded border px-1.5 py-0.5 text-[10px] tracking-label ${
                      n.status === "published"
                        ? "border-gold-600 text-gold-600"
                        : "border-ink-300 text-ink-700"
                    }`}
                  >
                    {n.status}
                  </span>
                </td>
                <td className="px-4 py-2.5 font-mono text-xs text-ink-500">
                  {n.published_at ? n.published_at.slice(0, 16).replace("T", " ") : "—"}
                </td>
                <td className="px-4 py-2.5 text-right">
                  <Link
                    href={`/admin/news?edit=${n.id}`}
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
