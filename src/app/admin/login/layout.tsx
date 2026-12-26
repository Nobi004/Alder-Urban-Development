import type { Metadata } from "next";
import type { ReactNode } from "react";

import { fontVariables } from "@/lib/fonts";
import "../../globals.css";

export const metadata: Metadata = {
  title: "Sign in — Alder Admin",
  robots: { index: false, follow: false },
};

/**
 * Root layout for /admin/login (second root layout — there is no
 * app/layout.tsx above it, by design, see app/[locale]/layout.tsx).
 * Deliberately does NOT read the session: it must render for signed-out
 * visitors without a redirect loop.
 */
export default function LoginLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" dir="ltr" className={fontVariables}>
      <body className="flex min-h-screen items-center justify-center bg-paper px-4 text-ink-900 antialiased">
        {children}
      </body>
    </html>
  );
}
