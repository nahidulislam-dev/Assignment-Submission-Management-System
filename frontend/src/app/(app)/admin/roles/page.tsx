"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { AdminOnly } from "@/components/AdminOnly";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { PermissionDto, RoleDto } from "@/lib/types";

const emptyRoleForm = { name: "", description: "" };

function RolesAdmin() {
  const { user: currentUser } = useAuth();

  const [roles, setRoles] = useState<RoleDto[]>([]);
  const [allPermissions, setAllPermissions] = useState<PermissionDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Role create/edit
  const [roleForm, setRoleForm] = useState(emptyRoleForm);
  const [editingRoleId, setEditingRoleId] = useState<number | null>(null);
  const [savingRole, setSavingRole] = useState(false);

  // Selected role's permission checklist
  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null);
  const [rolePermissionIds, setRolePermissionIds] = useState<Set<number>>(new Set());
  const [loadingPermissions, setLoadingPermissions] = useState(false);
  const [savingPermissions, setSavingPermissions] = useState(false);
  const [permissionsError, setPermissionsError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [roleList, permissionList] = await Promise.all([
        api.admin.roles.list(),
        api.admin.permissions.list(),
      ]);
      setRoles(roleList);
      setAllPermissions(permissionList);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load roles.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const loadRolePermissions = async (roleId: number) => {
    setSelectedRoleId(roleId);
    setLoadingPermissions(true);
    setPermissionsError(null);
    try {
      const perms = await api.admin.roles.permissions(roleId);
      setRolePermissionIds(new Set(perms.map((p) => p.id)));
    } catch (err) {
      setPermissionsError(
        err instanceof ApiError ? err.message : "Could not load this role's permissions.",
      );
    } finally {
      setLoadingPermissions(false);
    }
  };

  // ---- Role CRUD -----------------------------------------------------------

  const startEditRole = (r: RoleDto) => {
    setEditingRoleId(r.id);
    setRoleForm({ name: r.name, description: r.description ?? "" });
    setError(null);
  };

  const resetRoleForm = () => {
    setEditingRoleId(null);
    setRoleForm(emptyRoleForm);
  };

  const handleSubmitRole = async (e: FormEvent) => {
    e.preventDefault();
    setSavingRole(true);
    setError(null);
    try {
      const payload = {
        name: roleForm.name,
        description: roleForm.description || null,
      };
      if (editingRoleId) {
        await api.admin.roles.update(editingRoleId, payload);
      } else {
        await api.admin.roles.create(payload);
      }
      resetRoleForm();
      await load();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.fieldErrors?.map((f) => f.message).join(" ") || err.message
          : `Could not ${editingRoleId ? "update" : "create"} the role.`,
      );
    } finally {
      setSavingRole(false);
    }
  };

  const handleDeleteRole = async (r: RoleDto) => {
    if (!confirm(`Delete role "${r.name}"? This cannot be undone.`)) return;
    setError(null);
    try {
      await api.admin.roles.remove(r.id);
      if (editingRoleId === r.id) resetRoleForm();
      if (selectedRoleId === r.id) setSelectedRoleId(null);
      await load();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Could not delete the role. It may still be assigned to one or more users.",
      );
    }
  };

  // ---- Permission checklist -------------------------------------------------

  const groupedPermissions = useMemo(() => {
    const groups = new Map<string, PermissionDto[]>();
    for (const p of allPermissions) {
      const [resource] = p.name.split(".");
      const key = resource || "Other";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(p);
    }
    return Array.from(groups.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [allPermissions]);

  const selectedRole = roles.find((r) => r.id === selectedRoleId) ?? null;
  const isEditingOwnAdminRole =
    selectedRole?.name === "Admin" && currentUser?.roles.includes("Admin");

  const togglePermission = (permissionId: number) => {
    setRolePermissionIds((prev) => {
      const next = new Set(prev);
      if (next.has(permissionId)) {
        next.delete(permissionId);
      } else {
        next.add(permissionId);
      }
      return next;
    });
  };

  const toggleGroup = (permissions: PermissionDto[], checkAll: boolean) => {
    setRolePermissionIds((prev) => {
      const next = new Set(prev);
      for (const p of permissions) {
        if (checkAll) next.add(p.id);
        else next.delete(p.id);
      }
      return next;
    });
  };

  const handleSavePermissions = async () => {
    if (!selectedRoleId) return;
    setSavingPermissions(true);
    setPermissionsError(null);
    try {
      const original = await api.admin.roles.permissions(selectedRoleId);
      const originalIds = new Set(original.map((p) => p.id));

      const toAdd = [...rolePermissionIds].filter((id) => !originalIds.has(id));
      const toRemove = [...originalIds].filter((id) => !rolePermissionIds.has(id));

      if (toAdd.length > 0) {
        await api.admin.roles.assignPermissions(selectedRoleId, toAdd);
      }
      for (const permissionId of toRemove) {
        await api.admin.roles.removePermission(selectedRoleId, permissionId);
      }
    } catch (err) {
      setPermissionsError(
        err instanceof ApiError ? err.message : "Could not save permission changes.",
      );
    } finally {
      setSavingPermissions(false);
    }
  };

  return (
    <div>
      <p className="font-data text-xs uppercase tracking-[0.25em] text-brass">
        Administration
      </p>
      <h1 className="mb-6 font-display text-2xl font-semibold text-ink">
        Roles & permissions
      </h1>

      {error && (
        <p className="mb-4 border border-warn/30 bg-warn-soft px-3 py-2 text-sm text-warn">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-ink-soft">Loading…</p>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Roles list + create/edit */}
          <section className="border border-paper-line bg-white/40 p-5 lg:col-span-1">
            <h2 className="mb-3 font-display text-base font-semibold text-ink">
              Roles
            </h2>
            <ul className="mb-4 space-y-1 text-sm text-ink-soft">
              {roles.map((r) => (
                <li
                  key={r.id}
                  className={`ledger-rule flex items-center justify-between gap-2 py-1 ${
                    selectedRoleId === r.id ? "text-ink" : ""
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => loadRolePermissions(r.id)}
                    className="text-left hover:text-brass"
                  >
                    {r.name}
                    {r.description && (
                      <span className="ml-1 font-data text-xs text-ink-soft/70">
                        — {r.description}
                      </span>
                    )}
                  </button>
                  <span className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => startEditRole(r)}
                      className="font-data text-xs uppercase tracking-wide text-brass hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteRole(r)}
                      className="font-data text-xs uppercase tracking-wide text-warn hover:underline"
                    >
                      Delete
                    </button>
                  </span>
                </li>
              ))}
              {roles.length === 0 && <li>No roles yet.</li>}
            </ul>
            <form onSubmit={handleSubmitRole} className="space-y-2">
              {editingRoleId && (
                <p className="font-data text-xs uppercase tracking-wide text-brass">
                  Editing — {roles.find((r) => r.id === editingRoleId)?.name}
                </p>
              )}
              <input
                required
                placeholder="e.g. Librarian"
                value={roleForm.name}
                onChange={(e) =>
                  setRoleForm((prev) => ({ ...prev, name: e.target.value }))
                }
                className="w-full border border-paper-line bg-paper px-3 py-2 text-sm outline-none focus:border-brass focus:ring-1 focus:ring-brass"
              />
              <input
                placeholder="Description (optional)"
                value={roleForm.description}
                onChange={(e) =>
                  setRoleForm((prev) => ({ ...prev, description: e.target.value }))
                }
                className="w-full border border-paper-line bg-paper px-3 py-2 text-sm outline-none focus:border-brass focus:ring-1 focus:ring-brass"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={savingRole}
                  className="flex-1 bg-ink px-4 py-2 text-sm font-medium text-paper transition hover:bg-ink/90 disabled:opacity-60"
                >
                  {savingRole
                    ? "Saving…"
                    : editingRoleId
                      ? "Save changes"
                      : "Add role"}
                </button>
                {editingRoleId && (
                  <button
                    type="button"
                    onClick={resetRoleForm}
                    className="border border-paper-line px-4 py-2 text-sm text-ink-soft transition hover:bg-paper"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
            <p className="mt-3 text-xs text-ink-soft">
              Click a role on the left to view and edit its permissions.
            </p>
          </section>

          {/* Permission checklist for the selected role */}
          <section className="border border-paper-line bg-white/40 p-5 lg:col-span-2">
            {!selectedRoleId ? (
              <p className="text-sm text-ink-soft">
                Select a role to manage its permissions.
              </p>
            ) : (
              <>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-semibold text-ink">
                    Permissions — {selectedRole?.name}
                  </h2>
                  <button
                    type="button"
                    onClick={handleSavePermissions}
                    disabled={savingPermissions || loadingPermissions}
                    className="bg-ink px-4 py-2 text-sm font-medium text-paper transition hover:bg-ink/90 disabled:opacity-60"
                  >
                    {savingPermissions ? "Saving…" : "Save permissions"}
                  </button>
                </div>

                {isEditingOwnAdminRole && (
                  <p className="mb-3 border border-warn/30 bg-warn-soft px-3 py-2 text-xs text-warn">
                    You&apos;re signed in as Admin and editing the Admin role.
                    Removing permissions here (especially Role.View / Role.AssignPermission)
                    can lock every Admin — including you — out of this screen. Double-check
                    before saving.
                  </p>
                )}

                {permissionsError && (
                  <p className="mb-3 border border-warn/30 bg-warn-soft px-3 py-2 text-sm text-warn">
                    {permissionsError}
                  </p>
                )}

                {loadingPermissions ? (
                  <p className="text-sm text-ink-soft">Loading permissions…</p>
                ) : (
                  <div className="grid max-h-[32rem] gap-4 overflow-y-auto pr-1 sm:grid-cols-2">
                    {groupedPermissions.map(([resource, perms]) => {
                      const allChecked = perms.every((p) =>
                        rolePermissionIds.has(p.id),
                      );
                      return (
                        <div
                          key={resource}
                          className="border border-paper-line bg-paper/60 p-3"
                        >
                          <div className="mb-2 flex items-center justify-between">
                            <span className="font-data text-xs font-semibold uppercase tracking-wide text-ink">
                              {resource}
                            </span>
                            <button
                              type="button"
                              onClick={() => toggleGroup(perms, !allChecked)}
                              className="font-data text-[0.65rem] uppercase tracking-wide text-brass hover:underline"
                            >
                              {allChecked ? "Clear all" : "Check all"}
                            </button>
                          </div>
                          <div className="space-y-1">
                            {perms.map((p) => (
                              <label
                                key={p.id}
                                className="flex items-center gap-2 text-sm text-ink-soft"
                              >
                                <input
                                  type="checkbox"
                                  checked={rolePermissionIds.has(p.id)}
                                  onChange={() => togglePermission(p.id)}
                                />
                                {p.name}
                              </label>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export default function AdminRolesPage() {
  return (
    <AdminOnly permission="Role.View">
      <RolesAdmin />
    </AdminOnly>
  );
}
