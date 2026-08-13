"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import type { SchoolClassDto, SectionDto, SubjectDto } from "@/lib/types";

export default function NewAssignmentPage() {
  const router = useRouter();

  const [classes, setClasses] = useState<SchoolClassDto[]>([]);
  const [sections, setSections] = useState<SectionDto[]>([]);
  const [subjects, setSubjects] = useState<SubjectDto[]>([]);
  const [loadingLookups, setLoadingLookups] = useState(true);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [deadline, setDeadline] = useState("");
  const [maxMarks, setMaxMarks] = useState(100);
  const [schoolClassId, setSchoolClassId] = useState<number | "">("");
  const [sectionId, setSectionId] = useState<number | "">("");
  const [subjectId, setSubjectId] = useState<number | "">("");
  const [allowLateSubmission, setAllowLateSubmission] = useState(false);
  const [allowResubmission, setAllowResubmission] = useState(true);
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [c, s, sub] = await Promise.all([
          api.lookups.schoolClasses(),
          api.lookups.sections(),
          api.lookups.subjects(),
        ]);
        setClasses(c);
        setSections(s);
        setSubjects(sub);
      } catch (err) {
        setError(
          err instanceof ApiError ? err.message : "Could not load class/subject data."
        );
      } finally {
        setLoadingLookups(false);
      }
    })();
  }, []);

  const sectionsForClass = sections.filter((s) => s.classId === schoolClassId);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!schoolClassId || !subjectId || !deadline) return;

    setSubmitting(true);
    setError(null);
    try {
      const created = await api.assignments.create({
        title,
        description,
        deadline: new Date(deadline).toISOString(),
        maxMarks,
        allowLateSubmission,
        allowResubmission,
        schoolClassId,
        sectionId: sectionId || null,
        subjectId,
        attachmentFile,
      });
      router.push(`/assignments/${created.id}`);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.fieldErrors?.map((f) => f.message).join(" ") || err.message
          : "Could not create the assignment."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl">
      <p className="font-data text-xs uppercase tracking-[0.25em] text-brass">
        New entry
      </p>
      <h1 className="mb-6 font-display text-2xl font-semibold text-ink">
        Create assignment
      </h1>

      {loadingLookups ? (
        <p className="text-sm text-ink-soft">Loading form…</p>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 border border-paper-line bg-white/40 p-6"
        >
          <div>
            <label className="block text-xs font-medium uppercase tracking-wide text-ink-soft">
              Title
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full border border-paper-line bg-paper px-3 py-2 text-sm outline-none focus:border-brass focus:ring-1 focus:ring-brass"
              placeholder="Chapter 3 — Fractions Worksheet"
            />
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wide text-ink-soft">
              Description
            </label>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full border border-paper-line bg-paper px-3 py-2 text-sm outline-none focus:border-brass focus:ring-1 focus:ring-brass"
              placeholder="Solve all 10 questions from Chapter 3 and submit your answers."
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wide text-ink-soft">
                Deadline
              </label>
              <input
                required
                type="datetime-local"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="mt-1 w-full border border-paper-line bg-paper px-3 py-2 text-sm font-data outline-none focus:border-brass focus:ring-1 focus:ring-brass"
              />
            </div>
            <div>
              <label className="block text-xs font-medium uppercase tracking-wide text-ink-soft">
                Max marks
              </label>
              <input
                required
                type="number"
                min={1}
                value={maxMarks}
                onChange={(e) => setMaxMarks(Number(e.target.value))}
                className="mt-1 w-full border border-paper-line bg-paper px-3 py-2 text-sm font-data outline-none focus:border-brass focus:ring-1 focus:ring-brass"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wide text-ink-soft">
                Class
              </label>
              <select
                required
                value={schoolClassId}
                onChange={(e) => {
                  setSchoolClassId(Number(e.target.value));
                  setSectionId("");
                }}
                className="mt-1 w-full border border-paper-line bg-paper px-3 py-2 text-sm outline-none focus:border-brass focus:ring-1 focus:ring-brass"
              >
                <option value="">Select class</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium uppercase tracking-wide text-ink-soft">
                Section (optional)
              </label>
              <select
                value={sectionId}
                onChange={(e) =>
                  setSectionId(e.target.value ? Number(e.target.value) : "")
                }
                className="mt-1 w-full border border-paper-line bg-paper px-3 py-2 text-sm outline-none focus:border-brass focus:ring-1 focus:ring-brass"
              >
                <option value="">All sections</option>
                {sectionsForClass.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wide text-ink-soft">
              Subject
            </label>
            <select
              required
              value={subjectId}
              onChange={(e) => setSubjectId(Number(e.target.value))}
              className="mt-1 w-full border border-paper-line bg-paper px-3 py-2 text-sm outline-none focus:border-brass focus:ring-1 focus:ring-brass"
            >
              <option value="">Select subject</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wide text-ink-soft">
              Attachment (optional)
            </label>
            <input
              type="file"
              accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.zip,image/jpeg,image/png"
              onChange={(e) => setAttachmentFile(e.target.files?.[0] ?? null)}
              className="mt-1 w-full border border-paper-line bg-paper px-3 py-2 text-sm outline-none file:mr-3 file:border-0 file:bg-brass-soft file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-brass-dark focus:border-brass focus:ring-1 focus:ring-brass"
            />
            <p className="mt-1 text-xs text-ink-soft">
              PDF, Word, PowerPoint, Excel, image, text, or zip — up to 10MB.
            </p>
          </div>

          <div className="flex flex-col gap-2 pt-1">
            <label className="flex items-center gap-2 text-sm text-ink-soft">
              <input
                type="checkbox"
                checked={allowLateSubmission}
                onChange={(e) => setAllowLateSubmission(e.target.checked)}
                className="accent-brass"
              />
              Allow late submission after the deadline
            </label>
            <label className="flex items-center gap-2 text-sm text-ink-soft">
              <input
                type="checkbox"
                checked={allowResubmission}
                onChange={(e) => setAllowResubmission(e.target.checked)}
                className="accent-brass"
              />
              Allow students to update their submission before the deadline
            </label>
          </div>

          {error && (
            <p className="border border-warn/30 bg-warn-soft px-3 py-2 text-sm text-warn">
              {error}
            </p>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="bg-ink px-5 py-2.5 text-sm font-medium text-paper transition hover:bg-ink/90 disabled:opacity-60"
            >
              {submitting ? "Saving…" : "Save as draft"}
            </button>
            <button
              type="button"
              onClick={() => router.back()}
              className="border border-paper-line px-5 py-2.5 text-sm text-ink-soft hover:border-ink hover:text-ink"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
