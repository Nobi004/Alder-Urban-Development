"use client";

import { useEffect, useState, type FormEvent } from "react";

import type {
  ScopeGrant,
  User,
  UserScope,
  UserWithScopes,
} from "@/lib/admin/types";

const INPUT =
  "w-full rounded border border-ink-100 bg-paper px-3 py-2 text-sm text-ink-900 focus:border-gold-600 focus:outline-none disabled:opacity-60";
const LABEL = "mb-1 block text-xs font-medium tracking-label text-ink-500";

const ROLES = ["super_admin", "sub_admin", "editor", "reviewer", "viewer"] as const;
const ENTITY_TYPES = [
  "site_settings",
  "nav",
  "content_blocks",
  "media",
  "news",
  "careers",
  "contact",
  "legal",
  "stock",
  "users",
  "audit",
] as const;
const SECTORS = ["", "food", "hospitality", "fuel"] as const;

const CAPABILITIES = [
  { key: "can_view", label: "View" },
  { key: "can_edit", label: "Edit" },
  { key: "can_publish", label: "Publish" },
  { key: "can_delete", label: "Delete" },
] as const;

type Status =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved"; message: string }
  | { kind: "error"; message: string };

interface UserManagerProps {
  initial: User[];
  canManage: boolean;
}

export function UserManager({ initial, canManage }: UserManagerProps) {
  const [users, setUsers] = useState<User[]>(initial);
  const [editing, setEditing] = useState<UserWithScopes | null>(null);
  const [creating, setCreating] = useState(false);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  // Create form state
  const [createForm, setCreateForm] = useState({
    email: "",
    name: "",
    role: "editor" as (typeof ROLES)[number],
    password: "",
  });

  // Scope grant form state
  const [scopeGrants, setScopeGrants] = useState<ScopeGrant[]>([]);
  const [newScope, setNewScope] = useState<ScopeGrant>({
    entity_type: "site_settings",
    sector: "",
    can_view: true,
    can_edit: false,
    can_publish: false,
    can_delete: false,
  });

  const busy = status.kind === "saving";

  // ------------------------------------------------------------------ create

  function startCreate() {
    setCreating(true);
    setEditing(null);
    setStatus({ kind: "idle" });
    setCreateForm({
      email: "",
      name: "",
      role: "editor",
      password: "",
    });
  }

  function cancelCreate() {
    setCreating(false);
    setStatus({ kind: "idle" });
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus({ kind: "saving" });
    try {
      const res = await fetch("/api/v1/users", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: createForm.email,
          name: createForm.name,
          role: createForm.role,
          password: createForm.password,
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as {
          detail?: unknown;
        } | null;
        setStatus({
          kind: "error",
          message:
            typeof data?.detail === "string"
              ? data.detail
              : "Create failed",
        });
        return;
      }
      const created = (await res.json()) as User;
      setUsers((prev) => [...prev, created]);
      setCreating(false);
      setStatus({ kind: "saved", message: "User created" });
    } catch {
      setStatus({
        kind: "error",
        message: "Cannot reach the admin API — is the backend running?",
      });
    }
  }

  // ---------------------------------------------------------------- edit

  function startEdit(user: User) {
    setEditing({ ...user, scopes: [] });
    setCreating(false);
    setStatus({ kind: "idle" });
  }

  function cancelEdit() {
    setEditing(null);
    setStatus({ kind: "idle" });
  }

  async function handleSave() {
    if (!editing) return;
    setStatus({ kind: "saving" });
    try {
      const res = await fetch(`/api/v1/users/${editing.id}`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: editing.name,
          role: editing.role,
          is_active: editing.is_active,
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as {
          detail?: unknown;
        } | null;
        setStatus({
          kind: "error",
          message:
            typeof data?.detail === "string"
              ? data.detail
              : "Save failed",
        });
        return;
      }
      const saved = (await res.json()) as User;
      setUsers((prev) =>
        prev.map((u) => (u.id === saved.id ? saved : u)),
      );
      setEditing(null);
      setStatus({ kind: "saved", message: "User saved" });
    } catch {
      setStatus({
        kind: "error",
        message: "Cannot reach the admin API — is the backend running?",
      });
    }
  }

  async function handleDeactivate() {
    if (!editing) return;
    if (
      !window.confirm(
        `Deactivate "${editing.email}"? This is audited and cannot be undone from the UI.`,
      )
    )
      return;
    try {
      const res = await fetch(`/api/v1/users/${editing.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setStatus({ kind: "error", message: "Deactivate failed" });
        return;
      }
      setUsers((prev) =>
        prev.map((u) =>
          u.id === editing.id ? { ...u, is_active: false } : u,
        ),
      );
      setEditing(null);
      setStatus({ kind: "saved", message: "User deactivated" });
    } catch {
      setStatus({
        kind: "error",
        message: "Cannot reach the admin API — is the backend running?",
      });
    }
  }

  // ---------------------------------------------------------------- scopes

  useEffect(() => {
    if (!editing) return;
    (async () => {
      try {
        const res = await fetch(`/api/v1/users/${editing.id}/scopes`);
        if (res.ok) {
          const scopes = (await res.json()) as UserScope[];
          setEditing((prev) =>
            prev ? { ...prev, scopes } : null,
          );
          setScopeGrants(
            scopes.map((s) => ({
              entity_type: s.entity_type,
              sector: s.sector,
              can_view: s.can_view,
              can_edit: s.can_edit,
              can_publish: s.can_publish,
              can_delete: s.can_delete,
            })),
          );
        }
      } catch {
        // Ignore — scope management still works with empty grants
      }
    })();
  }, [editing]);

  async function handleSaveScopes() {
    if (!editing) return;
    setStatus({ kind: "saving" });
    try {
      const res = await fetch(`/api/v1/users/${editing.id}/scopes`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(scopeGrants),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as {
          detail?: unknown;
        } | null;
        setStatus({
          kind: "error",
          message:
            typeof data?.detail === "string"
              ? data.detail
              : "Save scopes failed",
        });
        return;
      }
      const body = (await res.json()) as { scopes: UserScope[] };
      setEditing((prev) =>
        prev ? { ...prev, scopes: body.scopes } : null,
      );
      setStatus({ kind: "saved", message: "Scopes saved" });
    } catch {
      setStatus({
        kind: "error",
        message: "Cannot reach the admin API — is the backend running?",
      });
    }
  }

  async function handleRevokeScope(scopeId: string) {
    if (!editing) return;
    try {
      const res = await fetch(
        `/api/v1/users/${editing.id}/scopes/${scopeId}`,
        { method: "DELETE" },
      );
      if (!res.ok) {
        setStatus({ kind: "error", message: "Revoke failed" });
        return;
      }
      setEditing((prev) =>
        prev
          ? { ...prev, scopes: prev.scopes.filter((s) => s.id !== scopeId) }
          : null,
      );
      setStatus({ kind: "saved", message: "Scope revoked" });
    } catch {
      setStatus({
        kind: "error",
        message: "Cannot reach the admin API — is the backend running?",
      });
    }
  }

  // ------------------------------------------------------------------ render

  const statusText =
    status.kind === "saved"
      ? status.message
      : status.kind === "error"
        ? status.message
      : "";

  return (
    <div className="space-y-6">
      {/* Create user form */}
      {creating && canManage ? (
        <form onSubmit={handleCreate} className="rounded-lg border border-ink-100 bg-white p-6 space-y-4">
          <h2 className="font-display text-xl text-ink-950">Create user</h2>
          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label className={LABEL}>Email</label>
              <input
                className={INPUT}
                value={createForm.email}
                onChange={(e) =>
                  setCreateForm((prev) => ({ ...prev, email: e.target.value }))
                }
                placeholder="ed@example.com"
              />
            </div>
            <div>
              <label className={LABEL}>Name</label>
              <input
                className={INPUT}
                value={createForm.name}
                onChange={(e) =>
                  setCreateForm((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="Ed Itor"
              />
            </div>
            <div>
              <label className={LABEL}>Role</label>
              <select
                className={INPUT}
                value={createForm.role}
                onChange={(e) =>
                  setCreateForm((prev) => ({
                    ...prev,
                    role: e.target.value as (typeof ROLES)[number],
                  }))
                }
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r.replace("_", " ")}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL}>Password</label>
              <input
                className={INPUT}
                type="password"
                value={createForm.password}
                onChange={(e) =>
                  setCreateForm((prev) => ({ ...prev, password: e.target.value }))
                }
                placeholder="Min 8 chars"
              />
            </div>
          </div>
          <div className="flex items-center gap-4 pt-4 border-t border-ink-100">
            <button
              type="submit"
              disabled={busy || !canManage}
              className="rounded bg-ink-950 px-5 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-ink-700 disabled:opacity-60"
            >
              {busy ? "Creating…" : "Create user"}
            </button>
            <button
              type="button"
              onClick={cancelCreate}
              className="rounded border border-ink-100 px-4 py-2 text-sm text-ink-700 hover:bg-ink-50"
            >
              Cancel
            </button>
            {status.kind === "saved" ? (
              <p role="status" className="text-sm text-gold-600">
                {statusText}
              </p>
            ) : null}
            {status.kind === "error" ? (
              <p role="alert" className="text-sm text-gold-600">
                {statusText}
              </p>
            ) : null}
          </div>
        </form>
      ) : (
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl text-ink-950">Users</h2>
          {canManage && !editing ? (
            <button
              type="button"
              onClick={startCreate}
              disabled={busy}
              className="rounded border border-ink-100 px-3 py-1.5 text-xs text-ink-700 transition-colors hover:bg-ink-100 disabled:opacity-60"
            >
              Create user
            </button>
          ) : null}
        </div>
      )}

      {/* User list table */}
      <div className="overflow-x-auto rounded-lg border border-ink-100 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink-100 text-xs tracking-label text-ink-500">
            <tr>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">Active</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr
                key={u.id}
                className="border-b border-ink-100/60 align-top last:border-0"
              >
                <td className="px-4 py-2.5 font-mono text-xs text-ink-500">
                  {u.email}
                </td>
                <td className="px-4 py-2.5 text-ink-700">{u.name}</td>
                <td className="px-4 py-2.5">
                  <span
                    className={`rounded border px-1.5 py-0.5 text-[10px] tracking-label ${
                      u.role === "super_admin"
                        ? "border-gold-600 text-gold-600"
                        : u.is_active
                          ? "border-ink-300 text-ink-700"
                          : "border-ink-300/50 text-ink-300/50"
                    }`}
                  >
                    {u.role.replace("_", " ")}
                  </span>
                </td>
                <td className="px-4 py-2.5">
                  <span
                    className={`rounded border px-1.5 py-0.5 text-[10px] tracking-label ${
                      u.is_active
                        ? "border-gold-600 text-gold-600"
                        : "border-ink-300 text-ink-700"
                    }`}
                  >
                    {u.is_active ? "yes" : "no"}
                  </span>
                </td>
                <td className="px-4 py-2.5 text-right">
                  {canManage && u.role !== "super_admin" ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(u)}
                        disabled={busy}
                        className="text-gold-600 text-xs hover:underline disabled:opacity-60"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditing({ ...u, scopes: [] });
                          handleDeactivate();
                        }}
                        disabled={busy || !u.is_active}
                        className="text-xs text-gold-600 hover:underline disabled:opacity-60"
                      >
                        Deactivate
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs text-ink-300">protected</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Edit user + scope management panel */}
      {editing && canManage ? (
        <div className="rounded-lg border border-ink-100 bg-white p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl text-ink-950">
              Edit {editing.name}
            </h2>
            <button
              type="button"
              onClick={cancelEdit}
              className="text-xs text-ink-500 hover:text-ink-900"
            >
              Done
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label className={LABEL}>Name</label>
              <input
                className={INPUT}
                value={editing.name}
                onChange={(e) =>
                  setEditing((prev) =>
                    prev ? { ...prev, name: e.target.value } : null,
                  )
                }
                disabled={!canManage}
              />
            </div>
            <div>
              <label className={LABEL}>Role</label>
              <select
                className={INPUT}
                value={editing.role}
                onChange={(e) =>
                  setEditing((prev) =>
                    prev
                      ? {
                          ...prev,
                          role: e.target.value as (typeof ROLES)[number],
                        }
                      : null,
                  )
                }
                disabled={!canManage}
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r.replace("_", " ")}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <label className="mr-2 {LABEL}">Active</label>
              <input
                type="checkbox"
                checked={editing.is_active}
                onChange={(e) =>
                  setEditing((prev) =>
                    prev ? { ...prev, is_active: e.target.checked } : null,
                  )
                }
                className="rounded border-ink-100 bg-paper text-ink-900 focus:ring-gold-600 disabled:opacity-60"
                disabled={!canManage}
              />
            </div>
            <div>
              <label className={LABEL}>Password (optional)</label>
              <input
                className={INPUT}
                type="password"
                placeholder="Leave blank to keep current"
                disabled={!canManage}
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-ink-100">
            <span className="text-xs tracking-label text-ink-500">
              Changes are saved immediately and audited.
            </span>
            <button
              type="button"
              onClick={() => handleSave()}
              disabled={busy || !canManage}
              className="rounded bg-ink-950 px-5 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-ink-700 disabled:opacity-60"
            >
              {busy ? "Saving…" : "Save user"}
            </button>
            {editing.is_active && editing.role !== "super_admin" ? (
              <button
                type="button"
                onClick={() => handleDeactivate()}
                disabled={busy || !canManage}
                className="rounded border border-gold-600 px-4 py-2 text-xs text-gold-600 hover:bg-gold-50 disabled:opacity-60"
              >
                Deactivate
              </button>
            ) : null}
          </div>

          {/* Scope management */}
          <h3 className="font-display text-lg text-ink-950">Scopes</h3>
          <p className="text-xs text-ink-500">
            Grant this user per-entity per-sector capabilities.
          </p>

          <div className="overflow-x-auto rounded-lg border border-ink-100 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-ink-100 text-xs tracking-label text-ink-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Entity</th>
                  <th className="px-4 py-3 font-medium">Sector</th>
                  {CAPABILITIES.map((c) => (
                    <th key={c.key} className="px-4 py-3 font-medium text-center">
                      {c.label}
                    </th>
                  ))}
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {scopeGrants.map((g, i) => (
                  <tr
                    key={`${g.entity_type}-${g.sector}-${i}`}
                    className="border-b border-ink-100/60 last:border-0"
                  >
                    <td className="px-4 py-2.5 font-mono text-xs text-ink-500">
                      {g.entity_type}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs text-ink-500">
                      {g.sector || "(all)"}
                    </td>
                    {CAPABILITIES.map((cap) => (
                      <td
                        key={cap.key}
                        className="px-4 py-2.5 text-center"
                      >
                        <input
                          type="checkbox"
                          checked={g[cap.key]}
                          onChange={(e) =>
                            setScopeGrants((prev) =>
                              prev.map((sg, j) =>
                                j === i
                                  ? { ...sg, [cap.key]: e.target.checked }
                                  : sg,
                              ),
                            )
                          }
                          className="rounded border-ink-100 bg-paper text-ink-900 focus:ring-gold-600 disabled:opacity-60"
                          disabled={!canManage}
                        />
                      </td>
                    ))}
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          const s = editing.scopes[i];
                          if (s) handleRevokeScope(s.id);
                        }}
                        disabled={busy || !canManage}
                        className="text-xs text-gold-600 hover:underline disabled:opacity-60"
                      >
                        Revoke
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h4 className="font-display text-base text-ink-950 mt-4">Add scope</h4>
          <div className="grid gap-4 sm:grid-cols-6">
            <div>
              <label className={LABEL}>Entity type</label>
              <select
                className={INPUT}
                value={newScope.entity_type}
                onChange={(e) =>
                  setNewScope((prev) => ({
                    ...prev,
                    entity_type: e.target.value as (typeof ENTITY_TYPES)[number],
                  }))
                }
                disabled={!canManage}
              >
                {ENTITY_TYPES.map((et) => (
                  <option key={et} value={et}>
                    {et}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL}>Sector</label>
              <select
                className={INPUT}
                value={newScope.sector}
                onChange={(e) =>
                  setNewScope((prev) => ({
                    ...prev,
                    sector: e.target.value as (typeof SECTORS)[number],
                  }))
                }
                disabled={!canManage}
              >
                {SECTORS.map((s) => (
                  <option key={s} value={s}>
                    {s || "(all sectors)"}
                  </option>
                ))}
              </select>
            </div>
            {CAPABILITIES.map((cap) => (
              <div key={cap.key} className="flex items-end">
                <label className="mr-1 text-xs font-medium tracking-label text-ink-500">
                  {cap.label}
                </label>
                <input
                  type="checkbox"
                  checked={newScope[cap.key]}
                  onChange={(e) =>
                    setNewScope((prev) => ({ ...prev, [cap.key]: e.target.checked }))
                  }
                  className="rounded border-ink-100 bg-paper text-ink-900 focus:ring-gold-600 disabled:opacity-60"
                  disabled={!canManage}
                />
              </div>
            ))}
            <div>
              <button
                type="button"
                onClick={() => {
                  setScopeGrants((prev) => [...prev, newScope]);
                  setNewScope({
                    entity_type: "site_settings",
                    sector: "",
                    can_view: true,
                    can_edit: false,
                    can_publish: false,
                    can_delete: false,
                  });
                }}
                disabled={busy || !canManage}
                className="rounded bg-ink-950 px-4 py-2 text-xs text-paper transition-colors hover:bg-ink-700 disabled:opacity-60"
              >
                Add
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-ink-100">
            <span className="text-xs tracking-label text-ink-500">
              Scope changes are saved together.
            </span>
            <button
              type="button"
              onClick={handleSaveScopes}
              disabled={busy || !canManage || scopeGrants.length === 0}
              className="rounded bg-ink-950 px-5 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-ink-700 disabled:opacity-60"
            >
              {busy ? "Saving…" : "Save scopes"}
            </button>
          </div>

          {status.kind === "saved" ? (
            <p role="status" className="text-sm text-gold-600">
              {statusText}
            </p>
          ) : null}
          {status.kind === "error" ? (
            <p role="alert" className="text-sm text-gold-600">
              {statusText}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
