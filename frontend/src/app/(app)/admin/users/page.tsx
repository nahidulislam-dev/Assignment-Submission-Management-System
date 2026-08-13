"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AdminOnly } from "@/components/AdminOnly";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { RoleDto, UserDto } from "@/lib/types";

interface UserRow extends UserDto {
  roles: RoleDto[];
}

const emptyEditForm = { username: "", email: "", isActive: true, password: "" };

function UsersAdmin() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [roles, setRoles] = useState<RoleDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [roleChoice, setRoleChoice] = useState<Record<number, string>>({});
  const [savingRoleFor, setSavingRoleFor] = useState<number | null>(null);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState(emptyEditForm);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [userList, roleList] = await Promise.all([
        api.admin.users.list(),
        api.admin.roles.list(),
      ]);
      const withRoles = await Promise.all(
        userList.map(async (u) => ({
          ...u,
          roles: await api.admin.users.roles(u.id).catch(() => []),
        })),
      );
      setUsers(withRoles);
      setRoles(roleList);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load users.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setFormError(null);
    try {
      await api.admin.users.create({
        username,
        email,
        password,
        isActive: true,
      });
      setUsername("");
      setEmail("");
      setPassword("");
      await load();
    } catch (err) {
      setFormError(
        err instanceof ApiError
          ? err.fieldErrors?.map((f) => f.message).join(" ") || err.message
          : "Could not create the user.",
      );
    } finally {
      setCreating(false);
    }
  };

  const handleAssignRole = async (userId: number) => {
    const roleId = Number(roleChoice[userId]);
    if (!roleId) return;
    setSavingRoleFor(userId);
    try {
      await api.admin.users.assignRole(userId, roleId);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not assign role.");
    } finally {
      setSavingRoleFor(null);
    }
  };

  const handleRemoveRole = async (userId: number, roleId: number) => {
    setSavingRoleFor(userId);
    try {
      await api.admin.users.removeRole(userId, roleId);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not remove role.");
    } finally {
      setSavingRoleFor(null);
    }
  };

  const startEdit = (u: UserRow) => {
    setEditingId(u.id);
    setEditForm({
      username: u.username,
      email: u.email,
      isActive: u.isActive,
      password: "",
    });
    setEditError(null);
  };

  const resetEdit = () => {
    setEditingId(null);
    setEditForm(emptyEditForm);
    setEditError(null);
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingId) return;
    setSavingEdit(true);
    setEditError(null);
    try {
      await api.admin.users.update(editingId, editForm);
      resetEdit();
      await load();
    } catch (err) {
      setEditError(
        err instanceof ApiError
          ? err.fieldErrors?.map((f) => f.message).join(" ") || err.message
          : "Could not update the user.",
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (u: UserRow) => {
    if (currentUser?.userId === u.id) {
      setError("You can't delete the account you're currently signed in with.");
      return;
    }
    if (!confirm(`Delete the login account "${u.username}"? This cannot be undone.`))
      return;
    setError(null);
    try {
      await api.admin.users.remove(u.id);
      if (editingId === u.id) resetEdit();
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not delete the user.");
    }
  };

  return (
    <div>
      <p className="font-data text-xs uppercase tracking-[0.25em] text-brass">
        Administration
      </p>
      <h1 className="mb-6 font-display text-2xl font-semibold text-ink">
        Users & roles
      </h1>

      <form
        onSubmit={handleCreate}
        className="mb-8 grid gap-4 border border-paper-line bg-white/40 p-6 sm:grid-cols-4"
      >
        <div className="sm:col-span-1">
          <label className="block text-xs font-medium uppercase tracking-wide text-ink-soft">
            Username
          </label>
          <input
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="mt-1 w-full border border-paper-line bg-paper px-3 py-2 text-sm outline-none focus:border-brass focus:ring-1 focus:ring-brass"
          />
        </div>
        <div className="sm:col-span-1">
          <label className="block text-xs font-medium uppercase tracking-wide text-ink-soft">
            Email
          </label>
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full border border-paper-line bg-paper px-3 py-2 text-sm outline-none focus:border-brass focus:ring-1 focus:ring-brass"
          />
        </div>
        <div className="sm:col-span-1">
          <label className="block text-xs font-medium uppercase tracking-wide text-ink-soft">
            Temporary password
          </label>
          <input
            required
            type="text"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full border border-paper-line bg-paper px-3 py-2 text-sm font-data outline-none focus:border-brass focus:ring-1 focus:ring-brass"
            placeholder="Temp@123"
          />
        </div>
        <div className="flex items-end sm:col-span-1">
          <button
            type="submit"
            disabled={creating}
            className="w-full bg-ink px-4 py-2.5 text-sm font-medium text-paper transition hover:bg-ink/90 disabled:opacity-60"
          >
            {creating ? "Creating…" : "Create user"}
          </button>
        </div>
        {formError && (
          <p className="sm:col-span-4 border border-warn/30 bg-warn-soft px-3 py-2 text-sm text-warn">
            {formError}
          </p>
        )}
        <p className="sm:col-span-4 text-xs text-ink-soft">
          After creating a user, assign a role below so they can sign in as
          Admin, Teacher, or Student. A Teacher/Student account also needs a
          matching Teacher/Student profile (see Teachers/Students screens) to
          be usable end-to-end — this UI covers the login/role side of user
          management the brief asks for.
        </p>
      </form>

      {editingId && (
        <form
          onSubmit={handleSaveEdit}
          className="mb-8 grid gap-4 border border-brass/40 bg-brass/5 p-6 sm:grid-cols-4"
        >
          <p className="sm:col-span-4 font-data text-xs uppercase tracking-wide text-brass">
            Editing — {users.find((u) => u.id === editingId)?.username}
          </p>
          <div className="sm:col-span-1">
            <label className="block text-xs font-medium uppercase tracking-wide text-ink-soft">
              Username
            </label>
            <input
              required
              value={editForm.username}
              onChange={(e) =>
                setEditForm((prev) => ({ ...prev, username: e.target.value }))
              }
              className="mt-1 w-full border border-paper-line bg-paper px-3 py-2 text-sm outline-none focus:border-brass focus:ring-1 focus:ring-brass"
            />
          </div>
          <div className="sm:col-span-1">
            <label className="block text-xs font-medium uppercase tracking-wide text-ink-soft">
              Email
            </label>
            <input
              required
              type="email"
              value={editForm.email}
              onChange={(e) =>
                setEditForm((prev) => ({ ...prev, email: e.target.value }))
              }
              className="mt-1 w-full border border-paper-line bg-paper px-3 py-2 text-sm outline-none focus:border-brass focus:ring-1 focus:ring-brass"
            />
          </div>
          <div className="sm:col-span-1">
            <label className="block text-xs font-medium uppercase tracking-wide text-ink-soft">
              New password (optional)
            </label>
            <input
              type="text"
              value={editForm.password}
              onChange={(e) =>
                setEditForm((prev) => ({ ...prev, password: e.target.value }))
              }
              placeholder="Leave blank to keep current"
              className="mt-1 w-full border border-paper-line bg-paper px-3 py-2 text-sm font-data outline-none focus:border-brass focus:ring-1 focus:ring-brass"
            />
          </div>
          <div className="sm:col-span-1">
            <label className="block text-xs font-medium uppercase tracking-wide text-ink-soft">
              Status
            </label>
            <label className="mt-1 flex h-[42px] items-center gap-2 border border-paper-line bg-paper px-3 text-sm">
              <input
                type="checkbox"
                checked={editForm.isActive}
                disabled={currentUser?.userId === editingId}
                onChange={(e) =>
                  setEditForm((prev) => ({ ...prev, isActive: e.target.checked }))
                }
              />
              Active (can sign in)
            </label>
          </div>
          {editError && (
            <p className="sm:col-span-4 border border-warn/30 bg-warn-soft px-3 py-2 text-sm text-warn">
              {editError}
            </p>
          )}
          <div className="flex gap-2 sm:col-span-4">
            <button
              type="submit"
              disabled={savingEdit}
              className="bg-ink px-4 py-2 text-sm font-medium text-paper transition hover:bg-ink/90 disabled:opacity-60"
            >
              {savingEdit ? "Saving…" : "Save changes"}
            </button>
            <button
              type="button"
              onClick={resetEdit}
              className="border border-paper-line px-4 py-2 text-sm text-ink-soft transition hover:bg-paper"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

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
                <th className="px-4 py-2 font-medium">Username</th>
                <th className="px-4 py-2 font-medium">Email</th>
                <th className="px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2 font-medium">Roles</th>
                <th className="px-4 py-2 font-medium">Assign role</th>
                <th className="px-4 py-2 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="ledger-rule">
                  <td className="px-4 py-3 text-ink">
                    {u.username}
                    {currentUser?.userId === u.id && (
                      <span className="ml-1 font-data text-[0.6rem] uppercase text-brass">
                        (you)
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-ink-soft">{u.email}</td>
                  <td className="px-4 py-3">
                    <span
                      className={
                        u.isActive
                          ? "font-data text-xs text-ink-soft"
                          : "font-data text-xs text-warn"
                      }
                    >
                      {u.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      {u.roles.length === 0 && (
                        <span className="text-xs text-ink-soft">
                          No role yet
                        </span>
                      )}
                      {u.roles.map((r) => (
                        <span
                          key={r.id}
                          className="stamp stamp-published !rotate-0 !text-[0.6rem]"
                        >
                          {r.name}
                          <button
                            type="button"
                            onClick={() => handleRemoveRole(u.id, r.id)}
                            disabled={savingRoleFor === u.id}
                            className="ml-1 text-ink-soft hover:text-warn"
                            aria-label={`Remove ${r.name} role`}
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <select
                        value={roleChoice[u.id] ?? ""}
                        onChange={(e) =>
                          setRoleChoice((prev) => ({
                            ...prev,
                            [u.id]: e.target.value,
                          }))
                        }
                        className="border border-paper-line bg-paper px-2 py-1.5 text-xs outline-none focus:border-brass focus:ring-1 focus:ring-brass"
                      >
                        <option value="">Select role</option>
                        {roles.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => handleAssignRole(u.id)}
                        disabled={savingRoleFor === u.id || !roleChoice[u.id]}
                        className="border border-paper-line px-3 py-1.5 text-xs text-ink-soft hover:border-ink hover:text-ink disabled:opacity-50"
                      >
                        Assign
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(u)}
                        className="font-data text-xs uppercase tracking-wide text-brass hover:underline"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(u)}
                        disabled={currentUser?.userId === u.id}
                        className="font-data text-xs uppercase tracking-wide text-warn hover:underline disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-sm text-ink-soft">
                    No users yet.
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

export default function AdminUsersPage() {
  return (
    <AdminOnly permission="User.View">
      <UsersAdmin />
    </AdminOnly>
  );
}
