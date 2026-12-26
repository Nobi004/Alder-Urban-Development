"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState, type FormEvent } from "react";

import { readError } from "@/lib/admin/errors";
import { ADMIN_DEV_MODE } from "@/lib/admin/constants";

/** `Retry-After` is a number of seconds. */
function tooManyAttempts(retryAfter: string | null): string {
  const seconds = Math.ceil(Number(retryAfter));
  if (!(seconds > 0)) return "Too many attempts, try again later";
  const [count, unit] =
    seconds < 60 ? [seconds, "second"] : [Math.ceil(seconds / 60), "minute"];
  return `Too many attempts, try again in ${count} ${unit}${count === 1 ? "" : "s"}`;
}

/**
 * Sign-in form. Posts to the proxied FastAPI endpoint; the Set-Cookie from
 * the response is stored same-origin by the browser, then we navigate to
 * /admin so the guarded root layout sees the fresh session.
 *
 * When ADMIN_DEV_MODE is true, /admin opens without signing in, so the page
 * links straight to it (local testing only).
 */
export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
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
        setError(
          res.status === 429
            ? tooManyAttempts(res.headers.get("retry-after"))
            : await readError(res, "Sign-in failed"),
        );
        return;
      }
      router.push("/admin");
    } catch {
      setError("Cannot reach the admin API — is the backend running?");
    } finally {
      setBusy(false);
    }
  }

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
          ⚠️ DEV MODE — <Link href="/admin" className="underline">open the panel without signing in</Link>. Saving still needs a real account.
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
