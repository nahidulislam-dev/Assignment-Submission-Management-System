"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AdminOnly } from "@/components/AdminOnly";
import { api, ApiError } from "@/lib/api";
import type {
  EmployeeDto,
  SubjectDto,
  SubjectTeacherDto,
  TeacherDto,
} from "@/lib/types";

function TeachingAdmin() {
  const [teachers, setTeachers] = useState<TeacherDto[]>([]);
  const [employees, setEmployees] = useState<EmployeeDto[]>([]);
  const [subjects, setSubjects] = useState<SubjectDto[]>([]);
  const [links, setLinks] = useState<SubjectTeacherDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [subjectId, setSubjectId] = useState<number | "">("");
  const [teacherId, setTeacherId] = useState<number | "">("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [t, e, s, l] = await Promise.all([
        api.admin.teachers.list(),
        api.admin.employees.list(),
        api.lookups.subjects(),
        api.admin.subjectTeachers.list(),
      ]);
      setTeachers(t);
      setEmployees(e);
      setSubjects(s);
      setLinks(l);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const teacherName = (teacher: TeacherDto) =>
    employees.find((e) => e.id === teacher.employeeId)?.fullName ??
    `Teacher #${teacher.id}`;

  const handleAssign = async (e: FormEvent) => {
    e.preventDefault();
    if (!subjectId || !teacherId) return;
    setSaving(true);
    setError(null);
    try {
      await api.admin.subjectTeachers.assign(subjectId, teacherId);
      setSubjectId("");
      setTeacherId("");
      await load();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not assign teacher.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (subjId: number, teachId: number) => {
    setSaving(true);
    setError(null);
    try {
      await api.admin.subjectTeachers.remove(subjId, teachId);
      await load();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not remove assignment.",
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
        Teacher assignments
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
          <form
            onSubmit={handleAssign}
            className="mb-6 flex flex-wrap items-end gap-3 border border-paper-line bg-white/40 p-5"
          >
            <div>
              <label className="block text-xs font-medium uppercase tracking-wide text-ink-soft">
                Subject
              </label>
              <select
                required
                value={subjectId}
                onChange={(e) => setSubjectId(Number(e.target.value))}
                className="mt-1 min-w-[180px] border border-paper-line bg-paper px-3 py-2 text-sm outline-none focus:border-brass focus:ring-1 focus:ring-brass"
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
                Teacher
              </label>
              <select
                required
                value={teacherId}
                onChange={(e) => setTeacherId(Number(e.target.value))}
                className="mt-1 min-w-[180px] border border-paper-line bg-paper px-3 py-2 text-sm outline-none focus:border-brass focus:ring-1 focus:ring-brass"
              >
                <option value="">Select teacher</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {teacherName(t)}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="bg-ink px-4 py-2.5 text-sm font-medium text-paper transition hover:bg-ink/90 disabled:opacity-60"
            >
              {saving ? "Saving…" : "Assign"}
            </button>
          </form>

          <div className="border border-paper-line">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="ledger-rule text-xs uppercase tracking-wide text-ink-soft">
                  <th className="px-4 py-2 font-medium">Subject</th>
                  <th className="px-4 py-2 font-medium">Teacher</th>
                  <th className="px-4 py-2 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {links.map((l) => {
                  const teacher = teachers.find((t) => t.id === l.teacherId);
                  return (
                    <tr key={`${l.subjectId}-${l.teacherId}`} className="ledger-rule">
                      <td className="px-4 py-3 text-ink">
                        {subjects.find((s) => s.id === l.subjectId)?.name ??
                          l.subjectId}
                      </td>
                      <td className="px-4 py-3 text-ink-soft">
                        {teacher ? teacherName(teacher) : l.teacherId}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleRemove(l.subjectId, l.teacherId)}
                          disabled={saving}
                          className="border border-paper-line px-3 py-1.5 text-xs text-ink-soft hover:border-warn hover:text-warn disabled:opacity-50"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {links.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-4 py-6 text-center text-sm text-ink-soft">
                      No teacher-subject assignments yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

export default function AdminTeachingPage() {
  return (
    <AdminOnly permission="SubjectTeacher.View">
      <TeachingAdmin />
    </AdminOnly>
  );
}
