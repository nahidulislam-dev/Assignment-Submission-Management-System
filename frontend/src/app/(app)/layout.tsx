"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { ADMIN_SECTIONS } from "@/lib/admin-sections";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, isLoading, logout, hasPermission } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace("/login");
    }
  }, [isLoading, user, router]);

  if (isLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="font-display text-ink-soft">Loading…</p>
      </div>
    );
  }

  const primaryRole = user.roles[0] ?? "Guest";

  return (
    <div className="min-h-screen">
      <header className="ledger-rule border-b bg-white/50">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Link href="/dashboard" className="flex items-baseline gap-3">
            <span className="font-data text-[0.65rem] uppercase tracking-[0.3em] text-brass">
              SchoolERP
            </span>
            <span className="font-display text-lg font-semibold text-ink">
              Assignment Register
            </span>
          </Link>

          <div className="flex items-center gap-4">
            <Link
              href="/dashboard"
              className="text-xs font-medium uppercase tracking-wide text-ink-soft transition hover:text-ink"
            >
              Dashboard
            </Link>
            <Link
              href="/assignments"
              className="text-xs font-medium uppercase tracking-wide text-ink-soft transition hover:text-ink"
            >
              Assignments
            </Link>
            {ADMIN_SECTIONS.some((s) => hasPermission(s.permission)) && (
              <Link
                href="/admin"
                className="text-xs font-medium uppercase tracking-wide text-ink-soft transition hover:text-ink"
              >
                Admin
              </Link>
            )}
            <div className="text-right leading-tight">
              <p className="text-sm text-ink">{user.username}</p>
              <span className="stamp stamp-published !rotate-0 !text-[0.6rem]">
                {primaryRole}
              </span>
            </div>
            <button
              onClick={logout}
              className="border border-paper-line px-3 py-1.5 text-xs font-medium text-ink-soft transition hover:border-ink hover:text-ink"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-8">{children}</main>
    </div>
  );
}
