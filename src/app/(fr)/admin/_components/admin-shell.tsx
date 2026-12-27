import type { ReactNode } from "react";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { AdminNav } from "./admin-nav";
import type { AdminRole } from "@/lib/auth/permissions";

/**
 * Admin shell (server component). Renders a responsive layout: a start-side
 * sidebar on desktop and a horizontally scrollable nav on mobile. Uses CSS
 * logical properties so RTL requires no layout rework.
 */
export function AdminShell({
  role,
  children,
}: {
  role: AdminRole;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[16rem_1fr]">
      <aside className="border-b border-brand-100 bg-surface lg:border-b-0 lg:border-e">
        <div className="px-4 py-4">
          <Link href="/admin" className="flex items-center gap-2">
            <Logo className="h-8 w-auto" />
            <span className="text-lg font-bold text-brand-500">Admin</span>
          </Link>
          <p className="mt-1 text-xs text-brand-900/60">
            Role: <span className="font-medium text-brand-700">{role}</span>
          </p>
        </div>
        <AdminNav role={role} />
      </aside>
      <main className="p-4 lg:p-8">{children}</main>
    </div>
  );
}
