import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { safeNextPath } from "@/lib/auth/guard";
import { getSessionUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false, nocache: true },
};

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; ok?: string; error?: string }>;
}) {
  if (await getSessionUser()) {
    redirect("/admin");
  }

  const params = await searchParams;
  const next = safeNextPath(params.next);

  return (
    <main className="admin-auth">
      <div className="admin-auth__panel">
        <p className="admin-eyebrow">Credibility at Scale</p>
        <h1>Administration sign in</h1>
        <p className="admin-lead">
          This area is for the author and trusted editors. Authorisation is
          checked on every page and action, not only at the door.
        </p>

        {params.ok ? (
          <p className="admin-alert admin-alert--success" role="status">
            {params.ok}
          </p>
        ) : null}
        {params.error ? (
          <p className="admin-alert admin-alert--error" role="alert">
            {params.error}
          </p>
        ) : null}

        <AdminLoginForm next={next} />

        <p className="admin-hint admin-auth__back">
          <Link href="/">Return to the public website</Link>
        </p>
      </div>
    </main>
  );
}
