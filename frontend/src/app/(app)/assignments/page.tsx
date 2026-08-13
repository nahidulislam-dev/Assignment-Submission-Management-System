"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { api, ApiError } from "@/lib/api";
import type { AssignmentDto } from "@/lib/types";
import { AssignmentStamp } from "@/components/StatusStamp";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function AssignmentsPage() {
  const { hasRole } = useAuth();
  const isStudent = hasRole("Student");
  const canManage = hasRole("Teacher") || hasRole("Admin");

  const [assignments, setAssignments] = useState<AssignmentDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      if (isStudent) {
        const data = await api.assignments.myAssignments();
        setAssignments(data);
      } else {
        const data = await api.assignments.list({ pageSize: 50 });
        setAssignments(data.items);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load assignments.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isStudent]);

  return (
    <div>
      <div className="mb-6 flex items-end justify-between">
        <div>
          <p className="font-data text-xs uppercase tracking-[0.25em] text-brass">
            {isStudent ? "Your work" : "Ledger"}
          </p>
          <h1 className="font-display text-2xl font-semibold text-ink">
            Assignments
          </h1>
        </div>
        {canManage && (
          <Link
            href="/assignments/new"
            className="border border-ink bg-ink px-4 py-2 text-sm font-medium text-paper transition hover:bg-ink/90"
          >
            + New assignment
          </Link>
        )}
      </div>

      {loading && <p className="text-sm text-ink-soft">Loading…</p>}
      {error && (
        <p className="border border-warn/30 bg-warn-soft px-3 py-2 text-sm text-warn">
          {error}
        </p>
      )}

      {!loading && !error && assignments.length === 0 && (
        <div className="border border-dashed border-paper-line p-10 text-center text-sm text-ink-soft">
          {isStudent
            ? "No assignments have been published to your class yet."
            : "No assignments yet — create the first one."}
        </div>
      )}

      <div className="border border-paper-line bg-white/40">
        {assignments.map((a) => (
          <Link
            key={a.id}
            href={`/assignments/${a.id}`}
            className="ledger-rule flex items-center justify-between gap-4 px-5 py-4 transition last:border-b-0 hover:bg-brass-soft/30"
          >
            <div className="min-w-0">
              <p className="truncate font-display text-base font-semibold text-ink">
                {a.title}
              </p>
              <p className="mt-0.5 text-xs text-ink-soft">
                {a.schoolClassName}
                {a.sectionName ? ` · ${a.sectionName}` : ""} · {a.subjectName}
                {!isStudent && ` · ${a.teacherName}`}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-4">
              <div className="text-right">
                <p className="font-data text-xs text-ink-soft">Due</p>
                <p className="font-data text-sm text-ink">
                  {formatDate(a.deadline)}
                </p>
              </div>
              {canManage && (
                <div className="text-right">
                  <p className="font-data text-xs text-ink-soft">Submissions</p>
                  <p className="font-data text-sm text-ink">
                    {a.submissionCount}
                  </p>
                </div>
              )}
              <AssignmentStamp status={a.status} />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
