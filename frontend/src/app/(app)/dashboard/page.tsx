"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { api, ApiError } from "@/lib/api";
import type { AssignmentDto, SubmissionDto } from "@/lib/types";
import { StatCard } from "@/components/StatCard";
import { AssignmentStamp } from "@/components/StatusStamp";
import { ADMIN_SECTIONS } from "@/lib/admin-sections";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function daysUntil(iso: string): number {
  const ms = new Date(iso).getTime() - Date.now();
  return Math.ceil(ms / (1000 * 60 * 60 * 24));
}

function ErrorNote({ message }: { message: string }) {
  return (
    <p className="border border-warn/30 bg-warn-soft px-3 py-2 text-sm text-warn">
      {message}
    </p>
  );
}

function EmptyNote({ children }: { children: React.ReactNode }) {
  return (
    <div className="border border-dashed border-paper-line p-6 text-center text-sm text-ink-soft">
      {children}
    </div>
  );
}

function SectionHeading({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="mb-4">
      <p className="font-data text-xs uppercase tracking-[0.25em] text-brass">
        {eyebrow}
      </p>
      <h1 className="font-display text-2xl font-semibold text-ink">{title}</h1>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Student                                                                  */
/* ---------------------------------------------------------------------- */

function StudentDashboard() {
  const [assignments, setAssignments] = useState<AssignmentDto[]>([]);
  const [submissions, setSubmissions] = useState<SubmissionDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const [a, s] = await Promise.all([
          api.assignments.myAssignments(),
          api.submissions.mySubmissions(),
        ]);
        setAssignments(a);
        setSubmissions(s);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Could not load your dashboard.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <p className="text-sm text-ink-soft">Loading…</p>;
  if (error) return <ErrorNote message={error} />;

  const submittedByAssignment = new Map(submissions.map((s) => [s.assignmentId, s]));
  const pending = assignments
    .filter((a) => !submittedByAssignment.has(a.id) && !a.isPastDeadline)
    .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime());
  const missed = assignments.filter(
    (a) => !submittedByAssignment.has(a.id) && a.isPastDeadline && !a.allowLateSubmission,
  );
  const graded = submissions
    .filter((s) => s.status === "Graded")
    .sort((a, b) => new Date(b.gradedAt ?? 0).getTime() - new Date(a.gradedAt ?? 0).getTime());

  const avgPercent =
    graded.length > 0
      ? Math.round(
          (graded.reduce(
            (sum, s) => sum + (s.marksObtained ?? 0) / s.assignmentMaxMarks,
            0,
          ) /
            graded.length) *
            1000,
        ) / 10
      : null;

  return (
    <div>
      <SectionHeading eyebrow="Your work" title="Dashboard" />

      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard label="Assigned" value={assignments.length} />
        <StatCard label="Submitted" value={submissions.length} accent="good" />
        <StatCard
          label="Awaiting you"
          value={pending.length}
          accent={pending.length > 0 ? "warn" : "ink"}
        />
        <StatCard
          label="Average score"
          value={avgPercent !== null ? `${avgPercent}%` : "—"}
          hint={graded.length > 0 ? `across ${graded.length} graded` : "no grades yet"}
          accent="brass"
        />
      </div>

      {missed.length > 0 && (
        <div className="mt-4 border border-warn/30 bg-warn-soft px-4 py-3 text-sm text-warn">
          {missed.length === 1
            ? "1 assignment passed its deadline without a submission."
            : `${missed.length} assignments passed their deadline without a submission.`}
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <div>
          <h2 className="mb-3 font-display text-base font-semibold text-ink">Due soon</h2>
          {pending.length === 0 ? (
            <EmptyNote>Nothing outstanding — you&rsquo;re all caught up.</EmptyNote>
          ) : (
            <div className="border border-paper-line bg-white/40">
              {pending.slice(0, 5).map((a) => {
                const left = daysUntil(a.deadline);
                return (
                  <Link
                    key={a.id}
                    href={`/assignments/${a.id}`}
                    className="ledger-rule flex items-center justify-between gap-4 px-4 py-3 transition last:border-b-0 hover:bg-brass-soft/30"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-semibold text-ink">
                        {a.title}
                      </p>
                      <p className="mt-0.5 text-xs text-ink-soft">
                        {a.subjectName} · {formatDate(a.deadline)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 font-data text-xs ${left <= 1 ? "text-warn" : "text-ink-soft"}`}
                    >
                      {left <= 0 ? "due today" : `${left}d left`}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        <div>
          <h2 className="mb-3 font-display text-base font-semibold text-ink">
            Recent feedback
          </h2>
          {graded.length === 0 ? (
            <EmptyNote>Nothing graded yet.</EmptyNote>
          ) : (
            <div className="border border-paper-line bg-white/40">
              {graded.slice(0, 5).map((s) => (
                <Link
                  key={s.id}
                  href={`/submissions/${s.id}`}
                  className="ledger-rule flex items-center justify-between gap-4 px-4 py-3 transition last:border-b-0 hover:bg-brass-soft/30"
                >
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-semibold text-ink">
                      {s.assignmentTitle}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-ink-soft">
                      {s.feedback || "No written feedback"}
                    </p>
                  </div>
                  <span className="shrink-0 font-data text-sm text-brass-dark">
                    {s.marksObtained}/{s.assignmentMaxMarks}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Teacher                                                                  */
/* ---------------------------------------------------------------------- */

function TeacherDashboard() {
  const [assignments, setAssignments] = useState<AssignmentDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const page = await api.assignments.list({ pageSize: 100 });
        setAssignments(page.items);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Could not load your dashboard.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <p className="text-sm text-ink-soft">Loading…</p>;
  if (error) return <ErrorNote message={error} />;

  const published = assignments.filter((a) => a.status === "Published");
  const drafts = assignments.filter((a) => a.status === "Draft");
  const totalSubmissions = assignments.reduce((sum, a) => sum + a.submissionCount, 0);
  const closingSoon = published
    .filter((a) => !a.isPastDeadline && daysUntil(a.deadline) <= 3)
    .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime());

  return (
    <div>
      <div className="mb-4 flex items-end justify-between">
        <SectionHeading eyebrow="Your classes" title="Dashboard" />
        <Link
          href="/assignments/new"
          className="border border-ink bg-ink px-4 py-2 text-sm font-medium text-paper transition hover:bg-ink/90"
        >
          + New assignment
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard label="Assignments" value={assignments.length} />
        <StatCard label="Published" value={published.length} accent="good" />
        <StatCard
          label="Drafts"
          value={drafts.length}
          hint={drafts.length > 0 ? "not visible to students" : undefined}
          accent={drafts.length > 0 ? "warn" : "ink"}
        />
        <StatCard label="Submissions received" value={totalSubmissions} accent="brass" />
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <div>
          <h2 className="mb-3 font-display text-base font-semibold text-ink">
            Closing within 3 days
          </h2>
          {closingSoon.length === 0 ? (
            <EmptyNote>No published assignment is closing soon.</EmptyNote>
          ) : (
            <div className="border border-paper-line bg-white/40">
              {closingSoon.map((a) => (
                <Link
                  key={a.id}
                  href={`/assignments/${a.id}`}
                  className="ledger-rule flex items-center justify-between gap-4 px-4 py-3 transition last:border-b-0 hover:bg-brass-soft/30"
                >
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-semibold text-ink">
                      {a.title}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-soft">
                      {a.schoolClassName}
                      {a.sectionName ? ` · ${a.sectionName}` : ""} · {a.submissionCount} submitted
                    </p>
                  </div>
                  <span className="shrink-0 font-data text-xs text-warn">
                    {formatDate(a.deadline)}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div>
          <h2 className="mb-3 font-display text-base font-semibold text-ink">
            Drafts to publish
          </h2>
          {drafts.length === 0 ? (
            <EmptyNote>No drafts waiting — everything is published.</EmptyNote>
          ) : (
            <div className="border border-paper-line bg-white/40">
              {drafts.slice(0, 5).map((a) => (
                <Link
                  key={a.id}
                  href={`/assignments/${a.id}`}
                  className="ledger-rule flex items-center justify-between gap-4 px-4 py-3 transition last:border-b-0 hover:bg-brass-soft/30"
                >
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-semibold text-ink">
                      {a.title}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-soft">
                      {a.schoolClassName}
                      {a.sectionName ? ` · ${a.sectionName}` : ""} · {a.subjectName}
                    </p>
                  </div>
                  <AssignmentStamp status={a.status} />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Admin                                                                    */
/* ---------------------------------------------------------------------- */

function AdminDashboard() {
  const [stats, setStats] = useState<{
    users: number;
    classes: number;
    subjects: number;
    assignments: number;
    submissions: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      setError(null);
      try {
        const [users, classes, subjects, assignmentsPage, submissionsPage] = await Promise.all([
          api.admin.users.list(),
          api.lookups.schoolClasses(),
          api.lookups.subjects(),
          api.assignments.list({ pageSize: 1 }),
          api.submissions.list({ pageSize: 1 }),
        ]);
        setStats({
          users: users.length,
          classes: classes.length,
          subjects: subjects.length,
          assignments: assignmentsPage.totalCount,
          submissions: submissionsPage.totalCount,
        });
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Could not load school-wide stats.");
      }
    })();
  }, []);

  const links = [...ADMIN_SECTIONS, { href: "/assignments", title: "All assignments", description: "Browse every assignment in the school." }];

  return (
    <div>
      <SectionHeading eyebrow="School-wide" title="Dashboard" />

      {error && <ErrorNote message={error} />}

      {!error && (
        <div className="grid gap-4 sm:grid-cols-5">
          <StatCard label="Users" value={stats?.users ?? "…"} />
          <StatCard label="Classes" value={stats?.classes ?? "…"} />
          <StatCard label="Subjects" value={stats?.subjects ?? "…"} />
          <StatCard label="Assignments" value={stats?.assignments ?? "…"} accent="brass" />
          <StatCard label="Submissions" value={stats?.submissions ?? "…"} accent="good" />
        </div>
      )}

      <h2 className="mb-3 mt-8 font-display text-base font-semibold text-ink">Manage</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className="block border border-paper-line bg-white/40 p-5 transition hover:border-brass"
          >
            <h3 className="font-display text-base font-semibold text-ink">{l.title}</h3>
            <p className="mt-2 text-sm text-ink-soft">{l.description}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Manage (permission-driven, any role)                                    */
/* ---------------------------------------------------------------------- */

/**
 * Shows admin-area quick links purely based on the user's effective
 * permissions (via `useAuth().hasPermission`), not their role — so if an
 * Admin grants a Teacher or Student one of the admin permissions on
 * /admin/roles, the matching card appears here without any code change or
 * re-login. Skipped for Admins, who already see the full list in
 * AdminDashboard above.
 */
function ManageSection() {
  const { hasPermission } = useAuth();
  if (hasPermission("User.View")) return null;

  const visible = ADMIN_SECTIONS.filter((s) => hasPermission(s.permission));
  if (visible.length === 0) return null;

  return (
    <div>
      <SectionHeading eyebrow="Granted to you" title="Manage" />
      <div className="grid gap-4 sm:grid-cols-2">
        {visible.map((s) => (
          <Link
            key={s.href}
            href={s.href}
            className="block border border-paper-line bg-white/40 p-5 transition hover:border-brass"
          >
            <h3 className="font-display text-base font-semibold text-ink">{s.title}</h3>
            <p className="mt-2 text-sm text-ink-soft">{s.description}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Page                                                                     */
/* ---------------------------------------------------------------------- */

export default function DashboardPage() {
  const { hasPermission } = useAuth();

  // Permission-driven, not role-name-driven: if an Admin changes what a
  // role/user can do on /admin/roles, this reflects it immediately (see
  // AuthContext.hasPermission), without needing the role to literally be
  // named "Teacher"/"Student" or the user to log out and back in.
  const showAdmin = hasPermission("User.View");
  const showTeacher = !showAdmin && hasPermission("Assignment.Create");
  const showStudent = !showAdmin && hasPermission("Submission.Submit");

  return (
    <div className="space-y-12">
      {showAdmin && <AdminDashboard />}
      {showTeacher && <TeacherDashboard />}
      {showStudent && <StudentDashboard />}
      <ManageSection />
    </div>
  );
}
