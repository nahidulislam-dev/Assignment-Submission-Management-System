"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { api, ApiError } from "@/lib/api";
import type { AssignmentDto, SubmissionDto } from "@/lib/types";
import { AssignmentStamp, SubmissionStamp } from "@/components/StatusStamp";
import { AttachmentLink } from "@/components/AttachmentLink";

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AssignmentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const assignmentId = Number(id);
  const router = useRouter();
  const { hasRole } = useAuth();
  const isStudent = hasRole("Student");
  const canManage = hasRole("Teacher") || hasRole("Admin");

  const [assignment, setAssignment] = useState<AssignmentDto | null>(null);
  const [submissions, setSubmissions] = useState<SubmissionDto[]>([]);
  const [mySubmission, setMySubmission] = useState<SubmissionDto | null>(null);
  const [answerText, setAnswerText] = useState("");
  const [answerFile, setAnswerFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const a = await api.assignments.get(assignmentId);
      setAssignment(a);

      if (canManage) {
        const page = await api.submissions.list({ assignmentId, pageSize: 100 });
        setSubmissions(page.items);
      }

      if (isStudent) {
        const mine = await api.submissions.mySubmissions();
        const found = mine.find((s) => s.assignmentId === assignmentId) ?? null;
        setMySubmission(found);
        setAnswerText(found?.answerText ?? "");
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load this assignment.");
    } finally {
      setLoading(false);
    }
  }, [assignmentId, canManage, isStudent]);

  useEffect(() => {
    load();
  }, [load]);

  const handlePublishToggle = async () => {
    if (!assignment) return;
    setBusy(true);
    setActionError(null);
    try {
      const updated =
        assignment.status === "Draft"
          ? await api.assignments.publish(assignment.id)
          : await api.assignments.unpublish(assignment.id);
      setAssignment(updated);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!assignment) return;
    if (!confirm("Delete this assignment? This cannot be undone.")) return;
    setBusy(true);
    setActionError(null);
    try {
      await api.assignments.remove(assignment.id);
      router.push("/assignments");
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Could not delete.");
      setBusy(false);
    }
  };

  const handleStudentSubmit = async () => {
    if (!assignment) return;
    setBusy(true);
    setActionError(null);
    try {
      if (mySubmission) {
        const updated = await api.submissions.update(mySubmission.id, answerText, answerFile);
        setMySubmission(updated);
      } else {
        const created = await api.submissions.submit(assignment.id, answerText, answerFile);
        setMySubmission(created);
      }
      setAnswerFile(null);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Could not submit.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <p className="text-sm text-ink-soft">Loading…</p>;
  if (error)
    return (
      <p className="border border-warn/30 bg-warn-soft px-3 py-2 text-sm text-warn">
        {error}
      </p>
    );
  if (!assignment) return null;

  const canStudentEdit =
    isStudent &&
    !assignment.isPastDeadline &&
    (!mySubmission || (assignment.allowResubmission && mySubmission.status !== "Graded"));

  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/assignments" className="text-xs text-ink-soft hover:text-ink">
        ← Back to assignments
      </Link>

      <div className="mt-3 mb-6 flex items-start justify-between gap-4">
        <div>
          <p className="font-data text-xs uppercase tracking-[0.25em] text-brass">
            {assignment.schoolClassName}
            {assignment.sectionName ? ` · ${assignment.sectionName}` : ""} ·{" "}
            {assignment.subjectName}
          </p>
          <h1 className="font-display text-2xl font-semibold text-ink">
            {assignment.title}
          </h1>
        </div>
        <AssignmentStamp status={assignment.status} />
      </div>

      <div className="mb-6 border border-paper-line bg-white/40 p-5">
        <p className="whitespace-pre-wrap text-sm text-ink">
          {assignment.description}
        </p>
        {assignment.attachmentPath && (
          <div className="mt-3">
            <AttachmentLink path={assignment.attachmentPath} label="Question sheet" />
          </div>
        )}
        <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-paper-line pt-4 font-data text-xs">
          <div>
            <dt className="text-ink-soft">Deadline</dt>
            <dd className="text-ink">{formatDateTime(assignment.deadline)}</dd>
          </div>
          <div>
            <dt className="text-ink-soft">Max marks</dt>
            <dd className="text-ink">{assignment.maxMarks}</dd>
          </div>
          <div>
            <dt className="text-ink-soft">Late submission</dt>
            <dd className="text-ink">
              {assignment.allowLateSubmission ? "Allowed" : "Not allowed"}
            </dd>
          </div>
          <div>
            <dt className="text-ink-soft">Resubmission</dt>
            <dd className="text-ink">
              {assignment.allowResubmission ? "Allowed" : "Not allowed"}
            </dd>
          </div>
        </dl>
      </div>

      {actionError && (
        <p className="mb-4 border border-warn/30 bg-warn-soft px-3 py-2 text-sm text-warn">
          {actionError}
        </p>
      )}

      {canManage && (
        <>
          <div className="mb-8 flex gap-3">
            <button
              onClick={handlePublishToggle}
              disabled={busy || (assignment.status === "Draft" && submissions.length > 0)}
              className="border border-ink bg-ink px-4 py-2 text-sm font-medium text-paper transition hover:bg-ink/90 disabled:opacity-50"
            >
              {assignment.status === "Draft" ? "Publish" : "Revert to draft"}
            </button>
            <button
              onClick={handleDelete}
              disabled={busy || submissions.length > 0}
              className="border border-warn px-4 py-2 text-sm font-medium text-warn transition hover:bg-warn-soft disabled:opacity-50"
            >
              Delete
            </button>
          </div>

          <h2 className="mb-3 font-display text-lg font-semibold text-ink">
            Submissions ({submissions.length})
          </h2>
          {submissions.length === 0 ? (
            <p className="border border-dashed border-paper-line p-6 text-center text-sm text-ink-soft">
              No submissions yet.
            </p>
          ) : (
            <div className="border border-paper-line bg-white/40">
              {submissions.map((s) => (
                <Link
                  key={s.id}
                  href={`/submissions/${s.id}`}
                  className="ledger-rule flex items-center justify-between px-5 py-3 transition last:border-b-0 hover:bg-brass-soft/30"
                >
                  <div>
                    <p className="text-sm font-medium text-ink">{s.studentName}</p>
                    <p className="font-data text-xs text-ink-soft">
                      Roll {s.studentRollNo} · Submitted {formatDateTime(s.submittedAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    {s.marksObtained !== null && s.marksObtained !== undefined && (
                      <span className="font-data text-sm text-ink">
                        {s.marksObtained}/{s.assignmentMaxMarks}
                      </span>
                    )}
                    <SubmissionStamp status={s.status} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </>
      )}

      {isStudent && (
        <div className="border border-paper-line bg-white/40 p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-ink">
              Your submission
            </h2>
            {mySubmission && <SubmissionStamp status={mySubmission.status} />}
          </div>

          {mySubmission?.status === "Graded" ? (
            <div className="space-y-3">
              <p className="whitespace-pre-wrap text-sm text-ink">
                {mySubmission.answerText}
              </p>
              {mySubmission.attachmentPath && (
                <AttachmentLink path={mySubmission.attachmentPath} label="Your file" />
              )}
              <div className="border border-brass/30 bg-brass-soft/40 px-4 py-3">
                <p className="font-data text-sm text-ink">
                  Marks: {mySubmission.marksObtained}/{mySubmission.assignmentMaxMarks}
                </p>
                {mySubmission.feedback && (
                  <p className="mt-1 text-sm text-ink-soft">
                    &ldquo;{mySubmission.feedback}&rdquo;
                  </p>
                )}
              </div>
            </div>
          ) : (
            <>
              <textarea
                rows={6}
                value={answerText}
                onChange={(e) => setAnswerText(e.target.value)}
                disabled={!canStudentEdit}
                placeholder="Write your answer here…"
                className="w-full border border-paper-line bg-paper px-3 py-2 text-sm outline-none focus:border-brass focus:ring-1 focus:ring-brass disabled:opacity-60"
              />

              {mySubmission?.attachmentPath && (
                <div className="mt-2">
                  <AttachmentLink
                    path={mySubmission.attachmentPath}
                    label="Currently attached"
                  />
                </div>
              )}

              {canStudentEdit && (
                <div className="mt-3">
                  <label className="block text-xs font-medium uppercase tracking-wide text-ink-soft">
                    {mySubmission?.attachmentPath
                      ? "Replace attachment (optional)"
                      : "Attach a file (optional)"}
                  </label>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.zip,image/jpeg,image/png"
                    onChange={(e) => setAnswerFile(e.target.files?.[0] ?? null)}
                    className="mt-1 w-full border border-paper-line bg-paper px-3 py-2 text-sm outline-none file:mr-3 file:border-0 file:bg-brass-soft file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-brass-dark focus:border-brass focus:ring-1 focus:ring-brass"
                  />
                </div>
              )}

              {canStudentEdit ? (
                <button
                  onClick={handleStudentSubmit}
                  disabled={busy || (!answerText.trim() && !answerFile)}
                  className="mt-3 bg-ink px-5 py-2.5 text-sm font-medium text-paper transition hover:bg-ink/90 disabled:opacity-50"
                >
                  {busy
                    ? "Saving…"
                    : mySubmission
                    ? "Update submission"
                    : "Submit answer"}
                </button>
              ) : (
                <p className="mt-3 text-xs text-ink-soft">
                  {assignment.isPastDeadline
                    ? "The deadline has passed and this assignment cannot be edited."
                    : "This submission can no longer be changed."}
                </p>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
