import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

/**
 * All internal navigation must go through these wrappers so the locale
 * prefix is applied (and locale changes keep the current pathname).
 * Never import `next/link` directly in components.
 */
export const { Link, redirect, usePathname, useRouter, getPathname } =
  createNavigation(routing);
