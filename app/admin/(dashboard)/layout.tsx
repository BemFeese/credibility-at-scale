import type { ReactNode } from "react";

import { AdminShell, type AdminNavItem } from "@/components/admin/AdminShell";
import { requireAdminPage } from "@/lib/auth/guard";

export const dynamic = "force-dynamic";

const nav: AdminNavItem[] = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/book", label: "Book & synopsis" },
  { href: "/admin/author", label: "Author profile" },
  { href: "/admin/chapters", label: "Chapters" },
  { href: "/admin/insights", label: "Insights & media" },
  { href: "/admin/retailers", label: "Buy links" },
  { href: "/admin/publishers", label: "Publisher" },
  { href: "/admin/social", label: "Social links" },
  { href: "/admin/enquiries", label: "Enquiries" },
  { href: "/admin/subscribers", label: "Subscribers" },
  { href: "/admin/media", label: "Media library" },
  { href: "/admin/settings", label: "SEO & settings" },
  { href: "/admin/users", label: "Accounts" },
  { href: "/admin/audit", label: "Audit log" },
];

export default async function AdminDashboardLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const { user } = await requireAdminPage();

  return (
    <AdminShell user={{ email: user.email, role: user.role }} nav={nav}>
      {children}
    </AdminShell>
  );
}
