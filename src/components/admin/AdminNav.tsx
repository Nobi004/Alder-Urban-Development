"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/settings", label: "Site settings" },
  { href: "/admin/nav", label: "Navigation" },
  { href: "/admin/content", label: "Content blocks" },
  { href: "/admin/media", label: "Media library" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/news", label: "News" },
  { href: "/admin/careers", label: "Careers" },
  { href: "/admin/contact", label: "Contact" },
  { href: "/admin/legal", label: "Legal" },
  { href: "/admin/audit", label: "Audit log" },
] as const;

export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Admin sections">
      {LINKS.map((link) => {
        const active =
          link.href === "/admin"
            ? pathname === "/admin"
            : pathname.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={
              active
                ? "block rounded bg-ink-700 px-3 py-2 text-sm text-gold-400"
                : "block rounded px-3 py-2 text-sm text-ink-100 transition-colors hover:bg-ink-900 hover:text-paper"
            }
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
