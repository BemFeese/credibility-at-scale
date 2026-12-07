"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

import { logoutAction } from "@/app/admin/actions/auth";

export type AdminNavItem = { href: string; label: string };

function isCurrent(pathname: string, href: string): boolean {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminShell({
  user,
  nav,
  children,
}: {
  user: { email: string; role: string };
  nav: AdminNavItem[];
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <div className="admin-shell">
      <a className="skip-link" href="#admin-main">
        Skip to admin content
      </a>

      {open ? (
        <button
          type="button"
          className="admin-scrim"
          aria-label="Close administration menu"
          onClick={() => setOpen(false)}
        />
      ) : null}

      <aside
        id="admin-sidebar"
        className={`admin-sidebar${open ? " is-open" : ""}`}
      >
        <Link href="/admin" className="admin-brand">
          <strong>Credibility at Scale</strong>
          <span>Administration</span>
        </Link>

        <nav className="admin-nav" aria-label="Administration sections">
          <ul>
            {nav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isCurrent(pathname, item.href) ? "page" : undefined}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="admin-sidebar__foot">
          <div className="admin-user">
            <span>Signed in as</span>
            <strong>{user.email}</strong>
            <span>{user.role === "admin" ? "Administrator" : "Editor"}</span>
          </div>
          <Link className="admin-button admin-button--small" href="/">
            View public site
          </Link>
          <form action={logoutAction}>
            <button className="admin-button admin-button--small admin-button--danger">
              Sign out
            </button>
          </form>
        </div>
      </aside>

      <div className="admin-main">
        <div className="admin-topbar">
          <button
            type="button"
            className="admin-button admin-menu-toggle"
            aria-expanded={open}
            aria-controls="admin-sidebar"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? "Close menu" : "Menu"}
          </button>
          <span className="admin-hint">
            Content management · changes are saved to the database
          </span>
        </div>
        <main className="admin-content" id="admin-main">
          {children}
        </main>
      </div>
    </div>
  );
}
