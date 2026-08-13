"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AdminOnly } from "@/components/AdminOnly";
import { api, ApiError } from "@/lib/api";
import type { CreateGuardianInput, GuardianDto } from "@/lib/types";

const emptyForm: CreateGuardianInput = {
  fullName: "",
  phoneNumber: "",
  email: "",
  address: "",
  occupation: "",
};

function GuardiansAdmin() {
  const [guardians, setGuardians] = useState<GuardianDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [searching, setSearching] = useState(false);

  const [form, setForm] = useState<CreateGuardianInput>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setGuardians(await api.admin.guardians.list());
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load guardians.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault();
    setSearching(true);
    setError(null);
    try {
      setGuardians(
        search.trim() ? await api.admin.guardians.search(search.trim()) : await api.admin.guardians.list(),
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Search failed.");
    } finally {
      setSearching(false);
    }
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setFormError(null);
  };

  const startEdit = (g: GuardianDto) => {
    setEditingId(g.id);
    setForm({
      fullName: g.fullName,
      phoneNumber: g.phoneNumber,
      email: g.email ?? "",
      address: g.address ?? "",
      occupation: g.occupation ?? "",
    });
    setFormError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (g: GuardianDto) => {
    if (
      !confirm(
        `Remove ${g.fullName}? Any student linked to them will lose this guardian link.`,
      )
    )
      return;
    try {
      await api.admin.guardians.remove(g.id);
      if (editingId === g.id) resetForm();
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not delete the guardian.");
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      if (editingId) {
        await api.admin.guardians.update(editingId, { ...form, id: editingId });
      } else {
        await api.admin.guardians.create(form);
      }
      resetForm();
      await load();
    } catch (err) {
      setFormError(
        err instanceof ApiError
          ? err.fieldErrors?.map((f) => f.message).join(" ") || err.message
          : "Could not save the guardian.",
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
        Guardians
      </h1>

      <form
        onSubmit={handleSubmit}
        className="mb-8 border border-paper-line bg-white/40 p-6"
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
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
              Phone number
            </label>
            <input
              required
              value={form.phoneNumber}
              onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
              className="mt-1 w-full border border-paper-line bg-paper px-3 py-2 text-sm outline-none focus:border-brass focus:ring-1 focus:ring-brass"
            />
          </div>
          <div>
            <label className="block text-xs font-medium uppercase tracking-wide text-ink-soft">
              Email
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="mt-1 w-full border border-paper-line bg-paper px-3 py-2 text-sm outline-none focus:border-brass focus:ring-1 focus:ring-brass"
            />
          </div>
          <div>
            <label className="block text-xs font-medium uppercase tracking-wide text-ink-soft">
              Occupation
            </label>
            <input
              value={form.occupation}
              onChange={(e) => setForm({ ...form, occupation: e.target.value })}
              className="mt-1 w-full border border-paper-line bg-paper px-3 py-2 text-sm outline-none focus:border-brass focus:ring-1 focus:ring-brass"
            />
          </div>
          <div className="sm:col-span-2">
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
            {saving ? "Saving…" : editingId ? "Save changes" : "Add guardian"}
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

      <form onSubmit={handleSearch} className="mb-4 flex gap-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or phone…"
          className="w-full max-w-xs border border-paper-line bg-paper px-3 py-2 text-sm outline-none focus:border-brass focus:ring-1 focus:ring-brass"
        />
        <button
          type="submit"
          disabled={searching}
          className="border border-paper-line px-4 py-2 text-sm text-ink-soft hover:border-ink hover:text-ink disabled:opacity-50"
        >
          {searching ? "Searching…" : "Search"}
        </button>
        {search && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              load();
            }}
            className="text-xs text-ink-soft hover:text-ink"
          >
            Clear
          </button>
        )}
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
                <th className="px-4 py-2 font-medium">Name</th>
                <th className="px-4 py-2 font-medium">Phone</th>
                <th className="px-4 py-2 font-medium">Email</th>
                <th className="px-4 py-2 font-medium">Occupation</th>
                <th className="px-4 py-2 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {guardians.map((g) => (
                <tr key={g.id} className="ledger-rule">
                  <td className="px-4 py-3 font-medium text-ink">{g.fullName}</td>
                  <td className="px-4 py-3 font-data text-ink-soft">{g.phoneNumber}</td>
                  <td className="px-4 py-3 text-ink-soft">{g.email || "—"}</td>
                  <td className="px-4 py-3 text-ink-soft">{g.occupation || "—"}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => startEdit(g)}
                        className="text-xs font-medium text-ink-soft hover:text-ink"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(g)}
                        className="text-xs font-medium text-warn hover:underline"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {guardians.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-sm text-ink-soft">
                    {search ? "No guardian matches that search." : "No guardians yet — add the first one above."}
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

export default function AdminGuardiansPage() {
  return (
    <AdminOnly permission="Guardian.View">
      <GuardiansAdmin />
    </AdminOnly>
  );
}
