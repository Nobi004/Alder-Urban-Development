"use client";

import { useEffect } from "react";

import { ADMIN_DEV_MODE } from "@/lib/admin/constants";

/**
 * Prominent banner shown on every admin page when ADMIN_DEV_MODE is true.
 * Reminds developers that authentication is disabled for local testing only
 * and must never be enabled in production.
 */
export function DevWarningBanner() {
  useEffect(() => {
    if (!ADMIN_DEV_MODE) return;
    console.warn(
      "[DevMode] Admin authentication is disabled. Do not enable ADMIN_DEV_MODE in production.",
    );
  }, []);

  if (!ADMIN_DEV_MODE) return null;

  return (
    <div className="fixed top-0 left-0 right-0 bg-gold-600 text-paper px-4 py-2 text-center z-50 font-medium text-sm">
      ⚠️ DEV MODE — Admin authentication is disabled. Do not use in production.
    </div>
  );
}
