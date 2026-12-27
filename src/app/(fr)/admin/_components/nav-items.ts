import type { Permission } from "@/lib/auth/permissions";

export interface NavItem {
  href: string;
  label: string;
  permission: Permission;
}

/**
 * Complete admin navigation (15 modules). Items are filtered client-side by the
 * current role purely for UX; authorization is always enforced server-side on
 * each page regardless of whether a link is visible.
 */
export const ADMIN_NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Dashboard", permission: "admin.dashboard.view" },
  { href: "/admin/users", label: "Users & Merchants", permission: "admin.users.view" },
  { href: "/admin/catalog", label: "Catalog & Categories", permission: "admin.catalog.view" },
  { href: "/admin/orders", label: "Orders", permission: "admin.orders.view" },
  { href: "/admin/logistics", label: "Logistics & Carriers", permission: "admin.logistics.view" },
  { href: "/admin/returns", label: "Returns & Disputes", permission: "admin.returns.view" },
  { href: "/admin/settlements", label: "COD Settlements", permission: "admin.settlements.view" },
  { href: "/admin/payments", label: "Payments", permission: "admin.payments.view" },
  { href: "/admin/ai", label: "AI Agents", permission: "admin.ai.view" },
  { href: "/admin/seo", label: "SEO & Analytics", permission: "admin.seo.view" },
  { href: "/admin/notifications", label: "Notifications & Support", permission: "admin.notifications.view" },
  { href: "/admin/settings", label: "Settings & Localization", permission: "admin.settings.view" },
  { href: "/admin/security", label: "Security & Audit", permission: "admin.security.view" },
  { href: "/admin/integrations", label: "Integrations & Jobs", permission: "admin.integrations.view" },
  { href: "/admin/reports", label: "Reports & Exports", permission: "admin.reports.view" },
];
