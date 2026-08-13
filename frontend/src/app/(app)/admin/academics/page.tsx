"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AdminOnly } from "@/components/AdminOnly";
import { api, ApiError } from "@/lib/api";
import type { ClassSubjectDto, SchoolClassDto, SectionDto, SubjectDto } from "@/lib/types";

const emptyClassForm = { name: "", displayOrder: 1 };
const emptySectionForm = { name: "", classId: "" as number | "" };
const emptySubjectForm = { name: "", code: "", fullMarks: 100, passMarks: 33 };

function AcademicsAdmin() {
  const [classes, setClasses] = useState<SchoolClassDto[]>([]);
  const [sections, setSections] = useState<SectionDto[]>([]);
  const [subjects, setSubjects] = useState<SubjectDto[]>([]);
  const [classSubjects, setClassSubjects] = useState<ClassSubjectDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Classes
  const [classForm, setClassForm] = useState(emptyClassForm);
  const [editingClassId, setEditingClassId] = useState<number | null>(null);
  const [savingClass, setSavingClass] = useState(false);

  // Sections
  const [sectionForm, setSectionForm] = useState(emptySectionForm);
  const [editingSectionId, setEditingSectionId] = useState<number | null>(null);
  const [savingSection, setSavingSection] = useState(false);

  // Subjects
  const [subjectForm, setSubjectForm] = useState(emptySubjectForm);
  const [editingSubjectId, setEditingSubjectId] = useState<number | null>(null);
  const [savingSubject, setSavingSubject] = useState(false);

  // Class ↔ subject curriculum mapping
  const [mapClassId, setMapClassId] = useState<number | "">("");
  const [mapSubjectId, setMapSubjectId] = useState<number | "">("");
  const [mapOptional, setMapOptional] = useState(false);
  const [savingMap, setSavingMap] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [c, s, sub, cs] = await Promise.all([
        api.lookups.schoolClasses(),
        api.lookups.sections(),
        api.lookups.subjects(),
        api.admin.classSubjects.list(),
      ]);
      setClasses(c);
      setSections(s);
      setSubjects(sub);
      setClassSubjects(cs);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  // ---- Classes -----------------------------------------------------------

  const startEditClass = (c: SchoolClassDto) => {
    setEditingClassId(c.id);
    setClassForm({ name: c.name, displayOrder: c.displayOrder });
    setError(null);
  };

  const resetClassForm = () => {
    setEditingClassId(null);
    setClassForm(emptyClassForm);
  };

  const handleSubmitClass = async (e: FormEvent) => {
    e.preventDefault();
    setSavingClass(true);
    setError(null);
    try {
      if (editingClassId) {
        await api.admin.classes.update(editingClassId, classForm);
      } else {
        await api.admin.classes.create(classForm);
      }
      resetClassForm();
      await load();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : `Could not ${editingClassId ? "update" : "create"} the class.`,
      );
    } finally {
      setSavingClass(false);
    }
  };

  const handleDeleteClass = async (c: SchoolClassDto) => {
    if (!confirm(`Delete class "${c.name}"? This cannot be undone.`)) return;
    setError(null);
    try {
      await api.admin.classes.remove(c.id);
      if (editingClassId === c.id) resetClassForm();
      await load();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Could not delete the class. It may still have sections, subjects, or students linked to it.",
      );
    }
  };

  // ---- Sections ------------------------------------------------------------

  const startEditSection = (s: SectionDto) => {
    setEditingSectionId(s.id);
    setSectionForm({ name: s.name, classId: s.classId });
    setError(null);
  };

  const resetSectionForm = () => {
    setEditingSectionId(null);
    setSectionForm(emptySectionForm);
  };

  const handleSubmitSection = async (e: FormEvent) => {
    e.preventDefault();
    if (!sectionForm.classId) return;
    setSavingSection(true);
    setError(null);
    try {
      const payload = { name: sectionForm.name, classId: sectionForm.classId };
      if (editingSectionId) {
        await api.admin.sections.update(editingSectionId, payload);
      } else {
        await api.admin.sections.create(payload);
      }
      resetSectionForm();
      await load();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : `Could not ${editingSectionId ? "update" : "create"} the section.`,
      );
    } finally {
      setSavingSection(false);
    }
  };

  const handleDeleteSection = async (s: SectionDto) => {
    if (!confirm(`Delete section "${s.name}"? This cannot be undone.`)) return;
    setError(null);
    try {
      await api.admin.sections.remove(s.id);
      if (editingSectionId === s.id) resetSectionForm();
      await load();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Could not delete the section. It may still have students or assignments linked to it.",
      );
    }
  };

  // ---- Subjects ------------------------------------------------------------

  const startEditSubject = (s: SubjectDto) => {
    setEditingSubjectId(s.id);
    setSubjectForm({
      name: s.name,
      code: s.code,
      fullMarks: s.fullMarks,
      passMarks: s.passMarks,
    });
    setError(null);
  };

  const resetSubjectForm = () => {
    setEditingSubjectId(null);
    setSubjectForm(emptySubjectForm);
  };

  const handleSubmitSubject = async (e: FormEvent) => {
    e.preventDefault();
    setSavingSubject(true);
    setError(null);
    try {
      if (editingSubjectId) {
        await api.admin.subjects.update(editingSubjectId, subjectForm);
      } else {
        await api.admin.subjects.create(subjectForm);
      }
      resetSubjectForm();
      await load();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : `Could not ${editingSubjectId ? "update" : "create"} the subject.`,
      );
    } finally {
      setSavingSubject(false);
    }
  };

  const handleDeleteSubject = async (s: SubjectDto) => {
    if (!confirm(`Delete subject "${s.name}"? This cannot be undone.`)) return;
    setError(null);
    try {
      await api.admin.subjects.remove(s.id);
      if (editingSubjectId === s.id) resetSubjectForm();
      await load();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Could not delete the subject. It may still be assigned to a teacher or an assignment.",
      );
    }
  };

  // ---- Class ↔ subject curriculum mapping ---------------------------------

  const handleAssignMapping = async (e: FormEvent) => {
    e.preventDefault();
    if (!mapClassId || !mapSubjectId) return;
    setSavingMap(true);
    setError(null);
    try {
      await api.admin.classSubjects.assign(mapClassId, mapSubjectId, mapOptional);
      setMapSubjectId("");
      setMapOptional(false);
      await load();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not add that subject to the class.",
      );
    } finally {
      setSavingMap(false);
    }
  };

  const handleRemoveMapping = async (cs: ClassSubjectDto) => {
    setError(null);
    try {
      await api.admin.classSubjects.remove(cs.classId, cs.subjectId);
      await load();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not remove that subject from the class.",
      );
    }
  };

  const subjectNameOf = (id: number) => subjects.find((s) => s.id === id)?.name ?? `#${id}`;
  const mappingsForClass = (classId: number) =>
    classSubjects.filter((cs) => cs.classId === classId);

  return (
    <div>
      <p className="font-data text-xs uppercase tracking-[0.25em] text-brass">
        Administration
      </p>
      <h1 className="mb-6 font-display text-2xl font-semibold text-ink">
        Classes, sections & subjects
      </h1>

      {error && (
        <p className="mb-4 border border-warn/30 bg-warn-soft px-3 py-2 text-sm text-warn">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-ink-soft">Loading…</p>
      ) : (
        <>
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Classes */}
          <section className="border border-paper-line bg-white/40 p-5">
            <h2 className="mb-3 font-display text-base font-semibold text-ink">
              Classes
            </h2>
            <ul className="mb-4 space-y-1 text-sm text-ink-soft">
              {classes.map((c) => (
                <li
                  key={c.id}
                  className="ledger-rule flex items-center justify-between gap-2 py-1"
                >
                  <span>
                    {c.name}{" "}
                    <span className="font-data text-xs text-ink-soft/70">
                      (order {c.displayOrder})
                    </span>
                  </span>
                  <span className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => startEditClass(c)}
                      className="font-data text-xs uppercase tracking-wide text-brass hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteClass(c)}
                      className="font-data text-xs uppercase tracking-wide text-warn hover:underline"
                    >
                      Delete
                    </button>
                  </span>
                </li>
              ))}
              {classes.length === 0 && <li>No classes yet.</li>}
            </ul>
            <form onSubmit={handleSubmitClass} className="space-y-2">
              {editingClassId && (
                <p className="font-data text-xs uppercase tracking-wide text-brass">
                  Editing — {classes.find((c) => c.id === editingClassId)?.name}
                </p>
              )}
              <input
                required
                placeholder="e.g. Class 7"
                value={classForm.name}
                onChange={(e) =>
                  setClassForm((prev) => ({ ...prev, name: e.target.value }))
                }
                className="w-full border border-paper-line bg-paper px-3 py-2 text-sm outline-none focus:border-brass focus:ring-1 focus:ring-brass"
              />
              <input
                required
                type="number"
                min={1}
                value={classForm.displayOrder}
                onChange={(e) =>
                  setClassForm((prev) => ({
                    ...prev,
                    displayOrder: Number(e.target.value),
                  }))
                }
                placeholder="Display order"
                className="w-full border border-paper-line bg-paper px-3 py-2 text-sm font-data outline-none focus:border-brass focus:ring-1 focus:ring-brass"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={savingClass}
                  className="flex-1 bg-ink px-4 py-2 text-sm font-medium text-paper transition hover:bg-ink/90 disabled:opacity-60"
                >
                  {savingClass
                    ? "Saving…"
                    : editingClassId
                      ? "Save changes"
                      : "Add class"}
                </button>
                {editingClassId && (
                  <button
                    type="button"
                    onClick={resetClassForm}
                    className="border border-paper-line px-4 py-2 text-sm text-ink-soft transition hover:bg-paper"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </section>

          {/* Sections */}
          <section className="border border-paper-line bg-white/40 p-5">
            <h2 className="mb-3 font-display text-base font-semibold text-ink">
              Sections
            </h2>
            <ul className="mb-4 space-y-1 text-sm text-ink-soft">
              {sections.map((s) => (
                <li
                  key={s.id}
                  className="ledger-rule flex items-center justify-between gap-2 py-1"
                >
                  <span>
                    {s.name}{" "}
                    <span className="font-data text-xs text-ink-soft/70">
                      ({classes.find((c) => c.id === s.classId)?.name ?? "?"})
                    </span>
                  </span>
                  <span className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => startEditSection(s)}
                      className="font-data text-xs uppercase tracking-wide text-brass hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSection(s)}
                      className="font-data text-xs uppercase tracking-wide text-warn hover:underline"
                    >
                      Delete
                    </button>
                  </span>
                </li>
              ))}
              {sections.length === 0 && <li>No sections yet.</li>}
            </ul>
            <form onSubmit={handleSubmitSection} className="space-y-2">
              {editingSectionId && (
                <p className="font-data text-xs uppercase tracking-wide text-brass">
                  Editing — {sections.find((s) => s.id === editingSectionId)?.name}
                </p>
              )}
              <select
                required
                value={sectionForm.classId}
                onChange={(e) =>
                  setSectionForm((prev) => ({
                    ...prev,
                    classId: Number(e.target.value),
                  }))
                }
                className="w-full border border-paper-line bg-paper px-3 py-2 text-sm outline-none focus:border-brass focus:ring-1 focus:ring-brass"
              >
                <option value="">Select class</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                required
                placeholder="e.g. B"
                value={sectionForm.name}
                onChange={(e) =>
                  setSectionForm((prev) => ({ ...prev, name: e.target.value }))
                }
                className="w-full border border-paper-line bg-paper px-3 py-2 text-sm outline-none focus:border-brass focus:ring-1 focus:ring-brass"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={savingSection}
                  className="flex-1 bg-ink px-4 py-2 text-sm font-medium text-paper transition hover:bg-ink/90 disabled:opacity-60"
                >
                  {savingSection
                    ? "Saving…"
                    : editingSectionId
                      ? "Save changes"
                      : "Add section"}
                </button>
                {editingSectionId && (
                  <button
                    type="button"
                    onClick={resetSectionForm}
                    className="border border-paper-line px-4 py-2 text-sm text-ink-soft transition hover:bg-paper"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </section>

          {/* Subjects */}
          <section className="border border-paper-line bg-white/40 p-5">
            <h2 className="mb-3 font-display text-base font-semibold text-ink">
              Subjects
            </h2>
            <ul className="mb-4 space-y-1 text-sm text-ink-soft">
              {subjects.map((s) => (
                <li
                  key={s.id}
                  className="ledger-rule flex items-center justify-between gap-2 py-1"
                >
                  <span>
                    {s.name}{" "}
                    <span className="font-data text-xs text-ink-soft/70">
                      ({s.code})
                    </span>
                  </span>
                  <span className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => startEditSubject(s)}
                      className="font-data text-xs uppercase tracking-wide text-brass hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSubject(s)}
                      className="font-data text-xs uppercase tracking-wide text-warn hover:underline"
                    >
                      Delete
                    </button>
                  </span>
                </li>
              ))}
              {subjects.length === 0 && <li>No subjects yet.</li>}
            </ul>
            <form onSubmit={handleSubmitSubject} className="space-y-2">
              {editingSubjectId && (
                <p className="font-data text-xs uppercase tracking-wide text-brass">
                  Editing — {subjects.find((s) => s.id === editingSubjectId)?.name}
                </p>
              )}
              <input
                required
                placeholder="e.g. Mathematics"
                value={subjectForm.name}
                onChange={(e) =>
                  setSubjectForm((prev) => ({ ...prev, name: e.target.value }))
                }
                className="w-full border border-paper-line bg-paper px-3 py-2 text-sm outline-none focus:border-brass focus:ring-1 focus:ring-brass"
              />
              <input
                required
                placeholder="e.g. MATH-07"
                value={subjectForm.code}
                onChange={(e) =>
                  setSubjectForm((prev) => ({ ...prev, code: e.target.value }))
                }
                className="w-full border border-paper-line bg-paper px-3 py-2 text-sm font-data outline-none focus:border-brass focus:ring-1 focus:ring-brass"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  type="number"
                  min={1}
                  value={subjectForm.fullMarks}
                  onChange={(e) =>
                    setSubjectForm((prev) => ({
                      ...prev,
                      fullMarks: Number(e.target.value),
                    }))
                  }
                  placeholder="Full marks"
                  className="w-full border border-paper-line bg-paper px-3 py-2 text-sm font-data outline-none focus:border-brass focus:ring-1 focus:ring-brass"
                />
                <input
                  required
                  type="number"
                  min={0}
                  value={subjectForm.passMarks}
                  onChange={(e) =>
                    setSubjectForm((prev) => ({
                      ...prev,
                      passMarks: Number(e.target.value),
                    }))
                  }
                  placeholder="Pass marks"
                  className="w-full border border-paper-line bg-paper px-3 py-2 text-sm font-data outline-none focus:border-brass focus:ring-1 focus:ring-brass"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={savingSubject}
                  className="flex-1 bg-ink px-4 py-2 text-sm font-medium text-paper transition hover:bg-ink/90 disabled:opacity-60"
                >
                  {savingSubject
                    ? "Saving…"
                    : editingSubjectId
                      ? "Save changes"
                      : "Add subject"}
                </button>
                {editingSubjectId && (
                  <button
                    type="button"
                    onClick={resetSubjectForm}
                    className="border border-paper-line px-4 py-2 text-sm text-ink-soft transition hover:bg-paper"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </section>
        </div>

        {/* Class ↔ subject curriculum mapping */}
        <section className="mt-6 border border-paper-line bg-white/40 p-5">
          <h2 className="mb-1 font-display text-base font-semibold text-ink">
            Curriculum — which subjects belong to which class
          </h2>
          <p className="mb-4 text-xs text-ink-soft">
            A subject only shows up for a class once it&rsquo;s linked here. Mark a
            subject optional (e.g. Higher Math, ICT Practical) if it doesn&rsquo;t apply
            to every student in the class.
          </p>

          <form onSubmit={handleAssignMapping} className="mb-5 flex flex-wrap items-end gap-2">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wide text-ink-soft">
                Class
              </label>
              <select
                required
                value={mapClassId}
                onChange={(e) => setMapClassId(Number(e.target.value))}
                className="mt-1 border border-paper-line bg-paper px-3 py-2 text-sm outline-none focus:border-brass focus:ring-1 focus:ring-brass"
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
                Subject
              </label>
              <select
                required
                value={mapSubjectId}
                onChange={(e) => setMapSubjectId(Number(e.target.value))}
                className="mt-1 border border-paper-line bg-paper px-3 py-2 text-sm outline-none focus:border-brass focus:ring-1 focus:ring-brass"
              >
                <option value="">Select subject</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2 pb-2.5 text-sm text-ink-soft">
              <input
                type="checkbox"
                checked={mapOptional}
                onChange={(e) => setMapOptional(e.target.checked)}
              />
              Optional
            </label>
            <button
              type="submit"
              disabled={savingMap}
              className="bg-ink px-4 py-2.5 text-sm font-medium text-paper transition hover:bg-ink/90 disabled:opacity-60"
            >
              {savingMap ? "Adding…" : "Add to class"}
            </button>
          </form>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {classes.map((c) => {
              const mapped = mappingsForClass(c.id);
              return (
                <div key={c.id} className="border border-paper-line p-3">
                  <p className="font-display text-sm font-semibold text-ink">{c.name}</p>
                  {mapped.length === 0 ? (
                    <p className="mt-1 text-xs text-ink-soft">No subjects linked yet.</p>
                  ) : (
                    <ul className="mt-2 space-y-1">
                      {mapped.map((cs) => (
                        <li
                          key={`${cs.classId}-${cs.subjectId}`}
                          className="flex items-center justify-between text-xs text-ink-soft"
                        >
                          <span>
                            {subjectNameOf(cs.subjectId)}
                            {cs.isOptional && (
                              <span className="ml-1 text-ink-soft/70">(optional)</span>
                            )}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveMapping(cs)}
                            className="font-data text-xs uppercase tracking-wide text-warn hover:underline"
                          >
                            Remove
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </section>
        </>
      )}
    </div>
  );
}

export default function AdminAcademicsPage() {
  return (
    <AdminOnly permission="SchoolClass.View">
      <AcademicsAdmin />
    </AdminOnly>
  );
}
