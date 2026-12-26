import Link from "next/link";

import { AdminApiError, adminFetch } from "@/lib/admin/api";
import { getCurrentAdmin } from "@/lib/admin/session";
import type { NavItem } from "@/lib/admin/types";
import { NavEditor } from "@/components/admin/NavEditor";
import { SessionExpired } from "@/components/admin/SessionExpired";

export const instant = false;

export const metadata = { title: "Navigation" };

/**
 * Server component: lists nav items ordered for rendering, and hands the
 * create/edit form to a client component.
 */
export default async function NavPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string | string[] }>;
}) {
  const { edit } = await searchParams;
  const user = await getCurrentAdmin();
  if (!user) return <SessionExpired />;

  let items: NavItem[] = [];
  let error: string | null = null;
  try {
    items = await adminFetch<NavItem[]>("/nav");
  } catch (e) {
    error =
      e instanceof AdminApiError
        ? e.message
        : "Could not load navigation items — is the backend running?";
  }

  // `?edit=<id>` opens that row in the editor; the key remounts it per row.
  const editing = items.find((row) => row.id === edit) ?? null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-ink-950">Navigation</h1>
        <p className="mt-1 max-w-3xl text-sm text-ink-500">
          Primary menu in both languages. Sort order drives the public
          header; children nest under a parent for future mega-menus.
        </p>
      </div>

      {error ? (
        <p role="alert" className="rounded border border-gold-600/40 bg-white px-4 py-3 text-sm text-gold-600">
          {error}
        </p>
      ) : null}

      <NavEditor
        key={editing?.id ?? "new"}
        initialEditing={editing}
        initial={items}
        canEdit={user.role !== "viewer"}
        canDelete={user.role === "super_admin" || user.role === "editor"}
      />

      <h2 className="font-display text-2xl text-ink-950">All nav items</h2>
      <div className="overflow-x-auto rounded-lg border border-ink-100 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink-100 text-xs tracking-label text-ink-500">
            <tr>
              <th className="px-4 py-3 font-medium">EN label</th>
              <th className="px-4 py-3 font-medium">AR label</th>
              <th className="px-4 py-3 font-medium">Href</th>
              <th className="px-4 py-3 font-medium">Sort</th>
              <th className="px-4 py-3 font-medium">Visible</th>
              <th className="px-4 py-3 font-medium">External</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr
                key={item.id}
                className="border-b border-ink-100/60 align-top last:border-0"
              >
                <td className="px-4 py-2.5 text-ink-700">{item.label_en}</td>
                <td className="px-4 py-2.5 text-ink-700">{item.label_ar}</td>
                <td className="px-4 py-2.5 font-mono text-xs text-ink-500">
                  {item.href}
                  {item.is_external ? (
                    <span className="text-ink-400 ml-1">(external)</span>
                  ) : null}
                </td>
                <td className="px-4 py-2.5 text-ink-700">{item.sort_order}</td>
                <td className="px-4 py-2.5">
                  <span
                    className={`rounded border px-1.5 py-0.5 text-[10px] tracking-label ${
                      item.is_visible
                        ? "border-gold-600 text-gold-600"
                        : "border-ink-300 text-ink-700"
                    }`}
                  >
                    {item.is_visible ? "yes" : "no"}
                  </span>
                </td>
                <td className="px-4 py-2.5 text-ink-700">
                  {item.is_external ? "yes" : "no"}
                </td>
                <td className="px-4 py-2.5 text-right">
                  <Link
                    href={`/admin/nav?edit=${item.id}`}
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
