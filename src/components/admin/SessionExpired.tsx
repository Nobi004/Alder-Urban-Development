"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Shown by the admin root layout when the session cookie exists but no
 * longer yields a user (expired JWT, deactivated account). A redirect here
 * would be attempted *after* the PPR shell has already streamed with a 200,
 * so the screen navigates client-side instead — with a plain link as the
 * no-JS fallback.
 */
export function SessionExpired() {
  const router = useRouter();

  useEffect(() => {
    const timer = setTimeout(() => router.replace("/admin/login"), 800);
    return () => clearTimeout(timer);
  }, [router]);

  return (
    <div className="max-w-sm text-center">
      <p className="text-xs tracking-label text-gold-600">Alder</p>
      <h1 className="font-display text-3xl text-ink-950">Session expired</h1>
      <p className="mt-2 text-sm text-ink-500">
        Taking you back to the sign-in page…
      </p>
      <Link
        href="/admin/login"
        className="mt-4 inline-block text-sm text-gold-600 underline"
      >
        Sign in again
      </Link>
    </div>
  );
}
