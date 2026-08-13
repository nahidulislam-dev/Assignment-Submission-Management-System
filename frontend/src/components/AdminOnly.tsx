"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";

/**
 * Client-side gate so users without access don't see admin screens rendered
 * at all. This is a UX convenience only — every action below still goes
 * through the backend's own permission-based authorization, which is the
 * real enforcement (same pattern as the rest of the frontend, see
 * frontend/README.md "Design").
 *
 * Pass `permission` to gate a specific screen by exactly the permission that
 * protects it on the backend (e.g. `Student.View`) — access then follows
 * whatever an Admin has configured for a role on /admin/roles, not a
 * hardcoded role check. Falls back to the Admin role if no permission is
 * given.
 */
export function AdminOnly({
  children,
  permission,
}: {
  children: ReactNode;
  permission?: string;
}) {
  const { hasRole, hasPermission } = useAuth();

  const allowed = permission ? hasPermission(permission) || hasRole("Admin") : hasRole("Admin");

  if (!allowed) {
    return (
      <div className="border border-paper-line bg-white/40 p-8 text-center">
        <p className="font-display text-lg font-semibold text-ink">
          Access restricted
        </p>
        <p className="mt-2 text-sm text-ink-soft">
          {permission
            ? `This page requires the "${permission}" permission.`
            : "This page is restricted to the Admin role."}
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

  return <>{children}</>;
}
