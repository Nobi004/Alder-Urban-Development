import Link from "next/link";

import { AdminApiError, adminFetch } from "@/lib/admin/api";
import { getCurrentAdmin } from "@/lib/admin/session";
import type { Career } from "@/lib/admin/types";
import { CareerEditor } from "@/components/admin/CareerEditor";
import { SessionExpired } from "@/components/admin/SessionExpired";

export const instant = false;

export const metadata = { title: "Careers" };

/**
 * Server component: lists career openings (newest first) and hands the
 * create/edit form to a client component.
 */
export default async function CareersPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string | string[] }>;
}) {
  const { edit } = await searchParams;
  const user = await getCurrentAdmin();
  if (!user) return <SessionExpired />;

  let careers: Career[] = [];
  let error: string | null = null;
  try {
    careers = await adminFetch<Career[]>("/careers");
  } catch (e) {
    error =
      e instanceof AdminApiError
        ? e.message
        : "Could not load careers — is the backend running?";
  }

  // `?edit=<id>` opens that row in the editor; the key remounts it per row.
  const editing = careers.find((row) => row.id === edit) ?? null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-ink-950">Careers</h1>
        <p className="mt-1 max-w-3xl text-sm text-ink-500">
          Job openings, bilingual (EN/AR). Published openings appear on the
          public careers page.
        </p>
      </div>

      {error ? (
        <p role="alert" className="rounded border border-gold-600/40 bg-white px-4 py-3 text-sm text-gold-600">
          {error}
        </p>
      ) : null}

      <CareerEditor
        key={editing?.id ?? "new"}
        initialEditing={editing}
        canManage={user.role !== "viewer"}
      />

      <h2 className="font-display text-2xl text-ink-950">All openings</h2>
      <div className="overflow-x-auto rounded-lg border border-ink-100 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink-100 text-xs tracking-label text-ink-500">
            <tr>
              <th className="px-4 py-3 font-medium">Title</th>
              <th className="px-4 py-3 font-medium">Department</th>
              <th className="px-4 py-3 font-medium">Location</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {careers.map((c) => (
              <tr
                key={c.id}
                className="border-b border-ink-100/60 align-top last:border-0"
              >
                <td className="px-4 py-2.5 text-ink-700">{c.title}</td>
                <td className="px-4 py-2.5 text-ink-700">{c.department}</td>
                <td className="px-4 py-2.5 text-ink-700">{c.location}</td>
                <td className="px-4 py-2.5">
                  <span
                    className={`rounded border px-1.5 py-0.5 text-[10px] tracking-label ${
                      c.status === "published"
                        ? "border-gold-600 text-gold-600"
                        : "border-ink-300 text-ink-700"
                    }`}
                  >
                    {c.status}
                  </span>
                </td>
                <td className="px-4 py-2.5 text-right">
                  <Link
                    href={`/admin/careers?edit=${c.id}`}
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
