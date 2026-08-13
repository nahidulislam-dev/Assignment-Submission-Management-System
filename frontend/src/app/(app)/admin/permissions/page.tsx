"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { AdminOnly } from "@/components/AdminOnly";
import { api, ApiError } from "@/lib/api";
import type { PermissionDto } from "@/lib/types";

function PermissionsAdmin() {
  const [permissions, setPermissions] = useState<PermissionDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setPermissions(await api.admin.permissions.list());
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load permissions.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const grouped = useMemo(() => {
    const groups = new Map<string, PermissionDto[]>();
    for (const p of permissions) {
      const [resource] = p.name.split(".");
      const key = resource || "Other";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(p);
    }
    return Array.from(groups.entries())
      .map(([resource, perms]) => [
        resource,
        [...perms].sort((a, b) => a.name.localeCompare(b.name)),
      ] as const)
      .sort(([a], [b]) => a.localeCompare(b));
  }, [permissions]);

  const resetForm = () => {
    setName("");
    setEditingId(null);
    setFormError(null);
  };

  const startEdit = (p: PermissionDto) => {
    setEditingId(p.id);
    setName(p.name);
    setFormError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (p: PermissionDto) => {
    if (
      !confirm(
        `Delete permission "${p.name}"? Any role currently granting it will lose it.`,
      )
    )
      return;
    try {
      await api.admin.permissions.remove(p.id);
      if (editingId === p.id) resetForm();
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not delete the permission.");
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      if (editingId) {
        await api.admin.permissions.update(editingId, name);
      } else {
        await api.admin.permissions.create(name);
      }
      resetForm();
      await load();
    } catch (err) {
      setFormError(
        err instanceof ApiError
          ? err.fieldErrors?.map((f) => f.message).join(" ") || err.message
          : "Could not save the permission.",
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
      <h1 className="mb-2 font-display text-2xl font-semibold text-ink">
        Permissions
      </h1>
      <p className="mb-6 max-w-2xl text-sm text-ink-soft">
        The individual permission definitions granted to roles on{" "}
        <Link href="/admin/roles" className="text-brass-dark hover:underline">
          /admin/roles
        </Link>
        . Named <span className="font-data">Resource.Action</span> (e.g.{" "}
        <span className="font-data">Assignment.Publish</span>) — this is where
        new ones are defined, not where they&rsquo;re assigned to a role.
      </p>

      <form
        onSubmit={handleSubmit}
        className="mb-8 flex flex-wrap items-end gap-3 border border-paper-line bg-white/40 p-6"
      >
        <div className="flex-1 min-w-[16rem]">
          <label className="block text-xs font-medium uppercase tracking-wide text-ink-soft">
            Name
          </label>
          <input
            required
            placeholder="e.g. Notice.Publish"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full border border-paper-line bg-paper px-3 py-2 text-sm font-data outline-none focus:border-brass focus:ring-1 focus:ring-brass"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="bg-ink px-5 py-2.5 text-sm font-medium text-paper transition hover:bg-ink/90 disabled:opacity-60"
        >
          {saving ? "Saving…" : editingId ? "Save changes" : "Add permission"}
        </button>
        {editingId && (
          <button
            type="button"
            onClick={resetForm}
            className="border border-paper-line px-4 py-2.5 text-sm text-ink-soft hover:border-ink hover:text-ink"
          >
            Cancel edit
          </button>
        )}
        {formError && (
          <p className="w-full border border-warn/30 bg-warn-soft px-3 py-2 text-sm text-warn">
            {formError}
          </p>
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
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {grouped.map(([resource, perms]) => (
            <div key={resource} className="border border-paper-line bg-white/40 p-4">
              <p className="mb-2 font-display text-sm font-semibold text-ink">{resource}</p>
              <ul className="space-y-1">
                {perms.map((p) => (
                  <li
                    key={p.id}
                    className="ledger-rule flex items-center justify-between gap-2 py-1 text-xs"
                  >
                    <span className="font-data text-ink-soft">{p.name}</span>
                    <span className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(p)}
                        className="text-ink-soft hover:text-ink"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(p)}
                        className="text-warn hover:underline"
                      >
                        Delete
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {permissions.length === 0 && (
            <p className="text-sm text-ink-soft">No permissions defined yet.</p>
          )}
        </div>
      )}
    </div>
  );
}

export default function AdminPermissionsPage() {
  return (
    <AdminOnly permission="Permission.View">
      <PermissionsAdmin />
    </AdminOnly>
  );
}
