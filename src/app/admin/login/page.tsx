"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";

import { ADMIN_DEV_MODE } from "@/lib/admin/constants";

/**
 * Sign-in form. Posts to the proxied FastAPI endpoint; the Set-Cookie from
 * the response is stored same-origin by the browser, then we navigate to
 * /admin so the guarded root layout sees the fresh session.
 *
 * When ADMIN_DEV_MODE is true, the form auto-submits with admin credentials
 * on mount so you can browse /admin without typing (local testing only).
 */
export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const autoSubmitDone = useRef(false);

  const onSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      setBusy(true);
      setError(null);
      try {
        const res = await fetch("/api/v1/auth/login", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        if (!res.ok) {
          const data = (await res.json().catch(() => null)) as {
            detail?: unknown;
          } | null;
          setError(
            typeof data?.detail === "string"
              ? data.detail
              : "Sign-in failed",
          );
          return;
        }
        router.push("/admin");
      } catch {
        setError("Cannot reach the admin API — is the backend running?");
      } finally {
        setBusy(false);
      }
    },
    [email, password, router],
  );

  useEffect(() => {
    if (!ADMIN_DEV_MODE || autoSubmitDone.current) return;
    autoSubmitDone.current = true;
    const timer = setTimeout(() => {
      setEmail("admin@alder.dev");
      setPassword("AdminPass123!");
      onSubmit(
        ({ preventDefault: () => {} } as unknown) as FormEvent<HTMLFormElement>,
      );
    }, 500);
    return () => clearTimeout(timer);
  }, [onSubmit]);

  return (
    <main className="w-full max-w-sm">
      <div className="mb-8 text-center">
        <p className="text-xs tracking-label text-gold-600">Alder</p>
        <h1 className="font-display text-3xl text-ink-950">Admin Panel</h1>
        <p className="mt-2 text-sm text-ink-500">
          Sign in to manage site content
        </p>
      </div>

      {ADMIN_DEV_MODE ? (
        <div className="rounded bg-gold-600/20 border border-gold-600/40 bg-white px-4 py-3 text-xs text-gold-600 text-center mb-4">
          ⚠️ DEV MODE — Auto-signing in as admin@alder.dev. Do not use in production.
        </div>
      ) : null}

      <form
        onSubmit={onSubmit}
        className="space-y-4 rounded-lg border border-ink-100 bg-white p-6 shadow-sm"
      >
        <div>
          <label
            htmlFor="email"
            className="mb-1 block text-xs font-medium tracking-label text-ink-500"
          >
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded border border-ink-100 bg-paper px-3 py-2 text-sm text-ink-900 focus:border-gold-600 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="password"
            className="mb-1 block text-xs font-medium tracking-label text-ink-500"
          >
            Password
          </label>
          <input
            id="password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded border border-ink-100 bg-paper px-3 py-2 text-sm text-ink-900 focus:border-gold-600 focus:outline-none"
          />
        </div>

        {error ? (
          <p role="alert" className="text-sm text-gold-600">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded bg-ink-950 px-4 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-ink-700 disabled:opacity-60"
        >
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <p className="mt-6 text-center text-xs text-ink-300">
        Staff access only · All activity is audited
      </p>
    </main>
  );
}
