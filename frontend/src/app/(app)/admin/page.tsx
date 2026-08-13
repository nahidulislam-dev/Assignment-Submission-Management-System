"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { ADMIN_SECTIONS } from "@/lib/admin-sections";

export default function AdminHomePage() {
  const { hasPermission, hasRole } = useAuth();
  const visible = ADMIN_SECTIONS.filter(
    (s) => hasPermission(s.permission) || hasRole("Admin"),
  );

  if (visible.length === 0) {
    return (
      <div className="border border-paper-line bg-white/40 p-8 text-center">
        <p className="font-display text-lg font-semibold text-ink">
          Access restricted
        </p>
        <p className="mt-2 text-sm text-ink-soft">
          You don&rsquo;t have any administration permissions yet.
        </p>
        <Link
          href="/assignments"
          className="mt-4 inline-block border border-paper-line px-4 py-2 text-xs text-ink-soft hover:border-ink hover:text-ink"
        >
          Back to assignments
        </Link>
      </div>
    );
  }

  return (
    <div>
      <p className="font-data text-xs uppercase tracking-[0.25em] text-brass">
        Administration
      </p>
      <h1 className="mb-6 font-display text-2xl font-semibold text-ink">
        Manage the school
      </h1>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((s) => (
          <Link
            key={s.href}
            href={s.href}
            className="block border border-paper-line bg-white/40 p-5 transition hover:border-brass"
          >
            <h2 className="font-display text-base font-semibold text-ink">
              {s.title}
            </h2>
            <p className="mt-2 text-sm text-ink-soft">{s.description}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
