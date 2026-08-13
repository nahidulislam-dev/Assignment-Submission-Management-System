"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { api, ApiError } from "@/lib/api";
import type { SubmissionDto } from "@/lib/types";
import { SubmissionStamp } from "@/components/StatusStamp";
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

export default function SubmissionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const submissionId = Number(id);
  const router = useRouter();

  const [submission, setSubmission] = useState<SubmissionDto | null>(null);
  const [marks, setMarks] = useState<number>(0);
  const [feedback, setFeedback] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const s = await api.submissions.get(submissionId);
      setSubmission(s);
      setMarks(s.marksObtained ?? 0);
      setFeedback(s.feedback ?? "");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load this submission.");
    } finally {
      setLoading(false);
    }
  }, [submissionId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleGrade = async () => {
    if (!submission) return;
    setBusy(true);
    setActionError(null);
    try {
      const updated = await api.submissions.grade(submission.id, marks, feedback);
      setSubmission(updated);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Could not save grade.");
    } finally {
      setBusy(false);
    }
  };

  const handleReturn = async () => {
    if (!submission) return;
    setBusy(true);
    setActionError(null);
    try {
      const updated = await api.submissions.changeStatus(
        submission.id,
        "ReturnedForRevision"
      );
      setSubmission(updated);
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : "Could not return this submission."
      );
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
  if (!submission) return null;

  return (
    <div className="mx-auto max-w-xl">
      <Link
        href={`/assignments/${submission.assignmentId}`}
        className="text-xs text-ink-soft hover:text-ink"
      >
        ← Back to {submission.assignmentTitle}
      </Link>

      <div className="mt-3 mb-6 flex items-start justify-between gap-4">
        <div>
          <p className="font-data text-xs uppercase tracking-[0.25em] text-brass">
            Roll {submission.studentRollNo}
          </p>
          <h1 className="font-display text-2xl font-semibold text-ink">
            {submission.studentName}
          </h1>
          <p className="mt-1 font-data text-xs text-ink-soft">
            Submitted {formatDateTime(submission.submittedAt)}
          </p>
        </div>
        <SubmissionStamp status={submission.status} />
      </div>

      <div className="mb-6 border border-paper-line bg-white/40 p-5">
        <p className="mb-1 text-xs font-medium uppercase tracking-wide text-ink-soft">
          Answer
        </p>
        <p className="whitespace-pre-wrap text-sm text-ink">
          {submission.answerText || "(no text answer provided)"}
        </p>
        {submission.attachmentPath && (
          <div className="mt-3">
            <AttachmentLink path={submission.attachmentPath} label="Submitted file" />
          </div>
        )}
      </div>

      {actionError && (
        <p className="mb-4 border border-warn/30 bg-warn-soft px-3 py-2 text-sm text-warn">
          {actionError}
        </p>
      )}

      <div className="border border-paper-line bg-white/40 p-5">
        <h2 className="mb-3 font-display text-lg font-semibold text-ink">
          Grade
        </h2>

        <div className="mb-4 grid grid-cols-[auto_1fr] items-center gap-3">
          <label className="text-xs font-medium uppercase tracking-wide text-ink-soft">
            Marks
          </label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={0}
              max={submission.assignmentMaxMarks}
              value={marks}
              onChange={(e) => setMarks(Number(e.target.value))}
              className="w-24 border border-paper-line bg-paper px-3 py-1.5 font-data text-sm outline-none focus:border-brass focus:ring-1 focus:ring-brass"
            />
            <span className="font-data text-sm text-ink-soft">
              / {submission.assignmentMaxMarks}
            </span>
          </div>
        </div>

        <label className="block text-xs font-medium uppercase tracking-wide text-ink-soft">
          Feedback
        </label>
        <textarea
          rows={4}
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
          placeholder="Write feedback for the student…"
          className="mt-1 mb-4 w-full border border-paper-line bg-paper px-3 py-2 text-sm outline-none focus:border-brass focus:ring-1 focus:ring-brass"
        />

        <div className="flex gap-3">
          <button
            onClick={handleGrade}
            disabled={busy}
            className="bg-ink px-5 py-2.5 text-sm font-medium text-paper transition hover:bg-ink/90 disabled:opacity-50"
          >
            {busy ? "Saving…" : "Save grade"}
          </button>
          {submission.status !== "Graded" && (
            <button
              onClick={handleReturn}
              disabled={busy}
              className="border border-paper-line px-5 py-2.5 text-sm text-ink-soft hover:border-ink hover:text-ink disabled:opacity-50"
            >
              Return for revision
            </button>
          )}
          <button
            onClick={() => router.push(`/assignments/${submission.assignmentId}`)}
            className="border border-paper-line px-5 py-2.5 text-sm text-ink-soft hover:border-ink hover:text-ink"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
