import type { ReactNode } from "react";

import { getCurrentAdmin } from "@/lib/admin/session";
import { fontVariables } from "@/lib/fonts";
import { ADMIN_DEV_MODE } from "@/lib/admin/constants";
import { AdminNav } from "@/components/admin/AdminNav";
import { LogoutButton } from "@/components/admin/LogoutButton";
import { SessionExpired } from "@/components/admin/SessionExpired";
import { DevWarningBanner } from "@/components/admin/DevWarningBanner";
import "../../globals.css";

/**
 * Root layout for the guarded /admin area (second root layout — sibling of
 * app/[locale], see its header comment). Anonymous visitors are redirected
 * by `src/proxy.ts` before rendering; a cookie that no longer resolves to a
 * user renders the expired screen (client-side navigation — a `redirect()`
 * here would run after the PPR shell already committed a 200). Every API
 * call is independently authorised by FastAPI regardless.
 *
 * In ADMIN_DEV_MODE, a mock super_admin session is used so you can browse
 * /admin without signing in (local testing only).
 */
export default async function PanelLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentAdmin();

  // Dev mode: bypass auth entirely with a mock super_admin session.
  if (ADMIN_DEV_MODE && !user) {
    const mockUser = {
      id: "dev-mode-user",
      email: "admin@alder.dev",
      name: "Dev Admin",
      role: "super_admin",
      is_active: true,
    };
    return (
      <html lang="en" dir="ltr" className={fontVariables}>
        <body className="min-h-screen bg-paper text-ink-900 antialiased">
          <DevWarningBanner />
          <div className="flex min-h-screen">
            <aside className="flex w-60 shrink-0 flex-col bg-ink-950 text-ink-100">
              <div className="border-b border-ink-700 px-5 py-5">
                <p className="text-xs tracking-label text-gold-400">Alder</p>
                <p className="font-display text-lg text-paper">Admin Panel</p>
              </div>

              <AdminNav />

              <div className="border-t border-ink-700 px-5 py-4">
                <p className="truncate text-xs text-ink-300" title={mockUser.email}>
                  {mockUser.email}
                </p>
                <span className="mt-1 inline-block rounded border border-gold-400/40 px-1.5 py-0.5 text-[10px] tracking-label text-gold-400">
                  {mockUser.role.replace("_", " ")}
                </span>
              </div>
            </aside>

            <div className="flex min-w-0 flex-1 flex-col">
              <header className="flex items-center justify-between gap-4 border-b border-ink-100 bg-paper-dim px-8 py-3">
                <p className="text-sm text-ink-500">
                  Content operations — every change is recorded
                </p>
                <div className="flex items-center gap-4">
                  <span className="text-sm text-ink-700">{mockUser.name}</span>
                  <LogoutButton />
                </div>
              </header>

              <main className="flex-1 px-8 py-8">{children}</main>
            </div>
          </div>
        </body>
      </html>
    );
  }

  if (!user) {
    return (
      <html lang="en" dir="ltr" className={fontVariables}>
        <body className="flex min-h-screen items-center justify-center bg-paper px-4 text-ink-900 antialiased">
          <SessionExpired />
        </body>
      </html>
    );
  }

  return (
    <html lang="en" dir="ltr" className={fontVariables}>
      <body className="min-h-screen bg-paper text-ink-900 antialiased">
        <DevWarningBanner />
        <div className="flex min-h-screen">
          <aside className="flex w-60 shrink-0 flex-col bg-ink-950 text-ink-100">
            <div className="border-b border-ink-700 px-5 py-5">
              <p className="text-xs tracking-label text-gold-400">Alder</p>
              <p className="font-display text-lg text-paper">Admin Panel</p>
            </div>

            <AdminNav />

            <div className="border-t border-ink-700 px-5 py-4">
              <p className="truncate text-xs text-ink-300" title={user.email}>
                {user.email}
              </p>
              <span className="mt-1 inline-block rounded border border-gold-400/40 px-1.5 py-0.5 text-[10px] tracking-label text-gold-400">
                {user.role.replace("_", " ")}
              </span>
            </div>
          </aside>

          <div className="flex min-w-0 flex-1 flex-col">
            <header className="flex items-center justify-between gap-4 border-b border-ink-100 bg-paper-dim px-8 py-3">
              <p className="text-sm text-ink-500">
                Content operations — every change is recorded
              </p>
              <div className="flex items-center gap-4">
                <span className="text-sm text-ink-700">{user.name}</span>
                <LogoutButton />
              </div>
            </header>

            <main className="flex-1 px-8 py-8">{children}</main>
          </div>
        </div>
      </body>
    </html>
    );
}
