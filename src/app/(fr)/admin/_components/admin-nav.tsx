"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ADMIN_NAV_ITEMS } from "./nav-items";
import { hasPermission, type AdminRole } from "@/lib/auth/permissions";

/**
 * Client navigation. Link visibility is a UX convenience only — it is NOT a
 * security control. Every page enforces its own permission server-side.
 */
export function AdminNav({ role }: { role: AdminRole }) {
  const pathname = usePathname();
  const items = ADMIN_NAV_ITEMS.filter((item) => hasPermission(role, item.permission));

  return (
    <nav className="flex gap-1 overflow-x-auto px-2 pb-2 lg:flex-col lg:overflow-visible lg:px-3 lg:pb-0">
      {items.map((item) => {
        const active =
          item.href === "/admin"
            ? pathname === "/admin"
            : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm transition-colors ${
              active
                ? "bg-brand-600 text-white"
                : "text-brand-900/80 hover:bg-brand-50 hover:text-brand-950"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
