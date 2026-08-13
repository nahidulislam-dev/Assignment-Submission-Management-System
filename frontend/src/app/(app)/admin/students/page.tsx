"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { AdminOnly } from "@/components/AdminOnly";
import { api, ApiError, attachmentUrl } from "@/lib/api";
import type {
  GuardianDto,
  SaveStudentInput,
  SchoolClassDto,
  SectionDto,
  StudentDto,
  StudentGuardianInput,
} from "@/lib/types";

const GENDERS = ["Male", "Female", "Other"];

const emptyForm: SaveStudentInput = {
  admissionNumber: "",
  fullName: "",
  dateOfBirth: "",
  rollNo: "",
  admissionDate: "",
  gender: "",
  bloodGroup: "",
  address: "",
  classId: 0,
  sectionId: 0,
  photoFile: null,
  guardians: [],
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function StudentsAdmin() {
  const [students, setStudents] = useState<StudentDto[]>([]);
  const [classes, setClasses] = useState<SchoolClassDto[]>([]);
  const [sections, setSections] = useState<SectionDto[]>([]);
  const [guardians, setGuardians] = useState<GuardianDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState<SaveStudentInput>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [s, c, sec, g] = await Promise.all([
        api.admin.students.list(),
        api.lookups.schoolClasses(),
        api.lookups.sections(),
        api.admin.guardians.list(),
      ]);
      setStudents(s);
      setClasses(c);
      setSections(sec);
      setGuardians(g);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load students.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const sectionsForClass = useMemo(
    () => sections.filter((s) => s.classId === form.classId),
    [sections, form.classId],
  );

  const className = (id: number) => classes.find((c) => c.id === id)?.name ?? `#${id}`;
  const sectionName = (id: number) => sections.find((s) => s.id === id)?.name ?? `#${id}`;

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setFormError(null);
  };

  const startEdit = (s: StudentDto) => {
    setEditingId(s.id);
    setForm({
      admissionNumber: s.admissionNumber,
      fullName: s.fullName,
      dateOfBirth: s.dateOfBirth.slice(0, 10),
      rollNo: s.rollNo,
      admissionDate: s.admissionDate.slice(0, 10),
      gender: s.gender,
      bloodGroup: s.bloodGroup ?? "",
      address: s.address ?? "",
      classId: s.classId,
      sectionId: s.sectionId,
      photoFile: null,
      guardians: s.guardians.map((g) => ({ guardianId: g.guardianId, relation: g.relation })),
    });
    setFormError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (s: StudentDto) => {
    if (!confirm(`Remove ${s.fullName} from the roster? This cannot be undone.`)) return;
    try {
      await api.admin.students.remove(s.id);
      if (editingId === s.id) resetForm();
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not delete the student.");
    }
  };

  const updateGuardianRow = (index: number, patch: Partial<StudentGuardianInput>) => {
    setForm((prev) => ({
      ...prev,
      guardians: prev.guardians.map((g, i) => (i === index ? { ...g, ...patch } : g)),
    }));
  };

  const addGuardianRow = () => {
    const firstUnused = guardians.find(
      (g) => !form.guardians.some((row) => row.guardianId === g.id),
    );
    if (!firstUnused) return;
    setForm((prev) => ({
      ...prev,
      guardians: [...prev.guardians, { guardianId: firstUnused.id, relation: "" }],
    }));
  };

  const removeGuardianRow = (index: number) => {
    setForm((prev) => ({
      ...prev,
      guardians: prev.guardians.filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.classId || !form.sectionId) {
      setFormError("Pick a class and section.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      if (editingId) {
        await api.admin.students.update(editingId, form);
      } else {
        await api.admin.students.create(form);
      }
      resetForm();
      await load();
    } catch (err) {
      setFormError(
        err instanceof ApiError
          ? err.fieldErrors?.map((f) => f.message).join(" ") || err.message
          : "Could not save the student.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <p className="font-data text-xs uppercase tracking-[0.25em] text-brass">
        Administration
      </p>
      <h1 className="mb-6 font-display text-2xl font-semibold text-ink">
        Students
      </h1>

      <form
        onSubmit={handleSubmit}
        className="mb-8 border border-paper-line bg-white/40 p-6"
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium uppercase tracking-wide text-ink-soft">
              Admission no.
            </label>
            <input
              required
              value={form.admissionNumber}
              onChange={(e) => setForm({ ...form, admissionNumber: e.target.value })}
              className="mt-1 w-full border border-paper-line bg-paper px-3 py-2 text-sm outline-none focus:border-brass focus:ring-1 focus:ring-brass"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium uppercase tracking-wide text-ink-soft">
              Full name
            </label>
            <input
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="mt-1 w-full border border-paper-line bg-paper px-3 py-2 text-sm outline-none focus:border-brass focus:ring-1 focus:ring-brass"
            />
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wide text-ink-soft">
              Roll no.
            </label>
            <input
              required
              value={form.rollNo}
              onChange={(e) => setForm({ ...form, rollNo: e.target.value })}
              className="mt-1 w-full border border-paper-line bg-paper px-3 py-2 text-sm outline-none focus:border-brass focus:ring-1 focus:ring-brass"
            />
          </div>
          <div>
            <label className="block text-xs font-medium uppercase tracking-wide text-ink-soft">
              Date of birth
            </label>
            <input
              required
              type="date"
              value={form.dateOfBirth}
              onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
              className="mt-1 w-full border border-paper-line bg-paper px-3 py-2 text-sm outline-none focus:border-brass focus:ring-1 focus:ring-brass"
            />
          </div>
          <div>
            <label className="block text-xs font-medium uppercase tracking-wide text-ink-soft">
              Admission date
            </label>
            <input
              required
              type="date"
              value={form.admissionDate}
              onChange={(e) => setForm({ ...form, admissionDate: e.target.value })}
              className="mt-1 w-full border border-paper-line bg-paper px-3 py-2 text-sm outline-none focus:border-brass focus:ring-1 focus:ring-brass"
            />
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wide text-ink-soft">
              Gender
            </label>
            <select
              required
              value={form.gender}
              onChange={(e) => setForm({ ...form, gender: e.target.value })}
              className="mt-1 w-full border border-paper-line bg-paper px-3 py-2 text-sm outline-none focus:border-brass focus:ring-1 focus:ring-brass"
            >
              <option value="">Select</option>
              {GENDERS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium uppercase tracking-wide text-ink-soft">
              Blood group
            </label>
            <input
              value={form.bloodGroup}
              onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
              placeholder="e.g. O+"
              className="mt-1 w-full border border-paper-line bg-paper px-3 py-2 text-sm outline-none focus:border-brass focus:ring-1 focus:ring-brass"
            />
          </div>
          <div>
            <label className="block text-xs font-medium uppercase tracking-wide text-ink-soft">
              Photo
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) =>
                setForm({ ...form, photoFile: e.target.files?.[0] ?? null })
              }
              className="mt-1 w-full border border-paper-line bg-paper px-2 py-1.5 text-xs outline-none file:mr-2 file:border-0 file:bg-paper-line file:px-2 file:py-1 file:text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wide text-ink-soft">
              Class
            </label>
            <select
              required
              value={form.classId || ""}
              onChange={(e) =>
                setForm({ ...form, classId: Number(e.target.value), sectionId: 0 })
              }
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
              Section
            </label>
            <select
              required
              value={form.sectionId || ""}
              onChange={(e) => setForm({ ...form, sectionId: Number(e.target.value) })}
              disabled={!form.classId}
              className="mt-1 w-full border border-paper-line bg-paper px-3 py-2 text-sm outline-none focus:border-brass focus:ring-1 focus:ring-brass disabled:opacity-50"
            >
              <option value="">Select section</option>
              {sectionsForClass.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-3">
            <label className="block text-xs font-medium uppercase tracking-wide text-ink-soft">
              Address
            </label>
            <input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="mt-1 w-full border border-paper-line bg-paper px-3 py-2 text-sm outline-none focus:border-brass focus:ring-1 focus:ring-brass"
            />
          </div>
        </div>

        <div className="mt-5">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-medium uppercase tracking-wide text-ink-soft">
              Guardians
            </label>
            <button
              type="button"
              onClick={addGuardianRow}
              disabled={guardians.length === 0 || form.guardians.length >= guardians.length}
              className="text-xs font-medium text-brass-dark hover:underline disabled:opacity-40 disabled:no-underline"
            >
              + Link a guardian
            </button>
          </div>

          {guardians.length === 0 && (
            <p className="mt-1 text-xs text-ink-soft">
              No guardian records exist yet — a student can still be saved without one.
            </p>
          )}

          {form.guardians.length > 0 && (
            <div className="mt-2 space-y-2">
              {form.guardians.map((row, i) => (
                <div key={i} className="flex items-center gap-2">
                  <select
                    value={row.guardianId}
                    onChange={(e) =>
                      updateGuardianRow(i, { guardianId: Number(e.target.value) })
                    }
                    className="flex-1 border border-paper-line bg-paper px-2 py-1.5 text-xs outline-none focus:border-brass focus:ring-1 focus:ring-brass"
                  >
                    {guardians.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.fullName} · {g.phoneNumber}
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    placeholder="Relation (e.g. Father)"
                    value={row.relation}
                    onChange={(e) => updateGuardianRow(i, { relation: e.target.value })}
                    className="w-40 border border-paper-line bg-paper px-2 py-1.5 text-xs outline-none focus:border-brass focus:ring-1 focus:ring-brass"
                  />
                  <button
                    type="button"
                    onClick={() => removeGuardianRow(i)}
                    className="px-2 text-ink-soft hover:text-warn"
                    aria-label="Remove guardian"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {formError && (
          <p className="mt-4 border border-warn/30 bg-warn-soft px-3 py-2 text-sm text-warn">
            {formError}
          </p>
        )}

        <div className="mt-5 flex items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="bg-ink px-5 py-2.5 text-sm font-medium text-paper transition hover:bg-ink/90 disabled:opacity-60"
          >
            {saving ? "Saving…" : editingId ? "Save changes" : "Add student"}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="border border-paper-line px-4 py-2 text-sm text-ink-soft hover:border-ink hover:text-ink"
            >
              Cancel edit
            </button>
          )}
        </div>
      </form>

      {error && (
        <p className="mb-4 border border-warn/30 bg-warn-soft px-3 py-2 text-sm text-warn">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-ink-soft">Loading…</p>
      ) : (
        <div className="border border-paper-line">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="ledger-rule text-xs uppercase tracking-wide text-ink-soft">
                <th className="px-4 py-2 font-medium">Student</th>
                <th className="px-4 py-2 font-medium">Admission no.</th>
                <th className="px-4 py-2 font-medium">Class</th>
                <th className="px-4 py-2 font-medium">Roll no.</th>
                <th className="px-4 py-2 font-medium">Guardians</th>
                <th className="px-4 py-2 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {students.map((s) => {
                const photo = attachmentUrl(s.photo);
                return (
                  <tr key={s.id} className="ledger-rule">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {photo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={photo}
                            alt=""
                            className="h-8 w-8 rounded-full border border-paper-line object-cover"
                          />
                        ) : (
                          <span className="flex h-8 w-8 items-center justify-center rounded-full border border-paper-line bg-brass-soft font-data text-xs text-brass-dark">
                            {s.fullName.charAt(0).toUpperCase()}
                          </span>
                        )}
                        <div>
                          <p className="font-medium text-ink">{s.fullName}</p>
                          <p className="text-xs text-ink-soft">
                            DOB {formatDate(s.dateOfBirth)}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-data text-ink-soft">
                      {s.admissionNumber}
                    </td>
                    <td className="px-4 py-3 text-ink-soft">
                      {className(s.classId)} · {sectionName(s.sectionId)}
                    </td>
                    <td className="px-4 py-3 text-ink-soft">{s.rollNo}</td>
                    <td className="px-4 py-3 text-ink-soft">
                      {s.guardians.length === 0
                        ? "—"
                        : s.guardians.map((g) => g.guardianName).join(", ")}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-3">
                        <button
                          type="button"
                          onClick={() => startEdit(s)}
                          className="text-xs font-medium text-ink-soft hover:text-ink"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(s)}
                          className="text-xs font-medium text-warn hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {students.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-sm text-ink-soft">
                    No students yet — add the first one above.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function AdminStudentsPage() {
  return (
    <AdminOnly permission="Student.View">
      <StudentsAdmin />
    </AdminOnly>
  );
}
