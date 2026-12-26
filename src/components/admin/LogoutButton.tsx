"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    try {
      await fetch("/api/v1/auth/logout", { method: "POST" });
    } catch {
      // Even if the API is unreachable, drop to the login screen — the
      // layout guard will refuse the stale cookie anyway.
    } finally {
      router.push("/admin/login");
    }
  }

  return (
    <button
      type="button"
      onClick={logout}
      disabled={busy}
      className="rounded border border-ink-100 px-3 py-1.5 text-xs font-medium text-ink-700 transition-colors hover:border-ink-300 hover:text-ink-950 disabled:opacity-60"
    >
      {busy ? "Signing out…" : "Sign out"}
    </button>
  );
}
