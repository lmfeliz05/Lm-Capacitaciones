"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchAdminUsersRequest,
  meRequest,
  updateAdminUserRolesRequest,
  updateAdminUserStatusRequest,
  type AdminUserItem,
  type UserRole,
} from "@/lib/api-client";

type Status = "loading" | "ready" | "forbidden" | "error";
type RoleFilter = "all" | UserRole;
type ActiveFilter = "all" | "active" | "inactive";

const roleLabels: Record<UserRole, string> = {
  admin: "Admin",
  instructor: "Instructor",
  alumno: "Alumno",
};

const roleOrder: UserRole[] = ["admin", "instructor", "alumno"];

export function AdminUsersPanel() {
  const [status, setStatus] = useState<Status>("loading");
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>("all");
  const [roleDraftByUser, setRoleDraftByUser] = useState<Record<string, UserRole[]>>({});
  const [savingUserId, setSavingUserId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const syncRoleDraft = useCallback((nextUsers: AdminUserItem[]) => {
    const nextDraft: Record<string, UserRole[]> = {};
    nextUsers.forEach((user) => {
      nextDraft[user.id] = [...user.roles];
    });
    setRoleDraftByUser(nextDraft);
  }, []);

  const loadUsers = useCallback(async () => {
    const filters = {
      search: search.trim() || undefined,
      role: roleFilter === "all" ? undefined : roleFilter,
      isActive:
        activeFilter === "all"
          ? undefined
          : activeFilter === "active"
            ? true
            : false,
    };

    const list = await fetchAdminUsersRequest(filters);
    setUsers(list);
    syncRoleDraft(list);
  }, [activeFilter, roleFilter, search, syncRoleDraft]);

  useEffect(() => {
    void meRequest()
      .then(async (me) => {
        if (!me.roles.includes("admin")) {
          setStatus("forbidden");
          return;
        }

        await loadUsers();
        setStatus("ready");
      })
      .catch(() => {
        setStatus("error");
        setMessage("No se pudo cargar el panel de administración.");
      });
  }, [loadUsers]);

  const onApplyFilters = async () => {
    if (status !== "ready") {
      return;
    }

    setMessage(null);
    try {
      await loadUsers();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo aplicar filtros.");
    }
  };

  const onToggleStatus = async (user: AdminUserItem) => {
    setSavingUserId(user.id);
    setMessage(null);
    try {
      const updated = await updateAdminUserStatusRequest(user.id, !user.isActive);
      setUsers((prev) => prev.map((item) => (item.id === user.id ? updated : item)));
      setRoleDraftByUser((prev) => ({ ...prev, [updated.id]: [...updated.roles] }));
      setMessage(`Estado actualizado para ${updated.fullName}.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo actualizar el estado.");
    } finally {
      setSavingUserId(null);
    }
  };

  const onToggleRoleDraft = (userId: string, role: UserRole) => {
    setRoleDraftByUser((prev) => {
      const current = prev[userId] ?? [];
      const exists = current.includes(role);
      const next = exists ? current.filter((item) => item !== role) : [...current, role];
      return { ...prev, [userId]: next };
    });
  };

  const onSaveRoles = async (user: AdminUserItem) => {
    const nextRoles = roleDraftByUser[user.id] ?? [];
    if (nextRoles.length === 0) {
      setMessage("Cada usuario debe conservar al menos un rol.");
      return;
    }

    setSavingUserId(user.id);
    setMessage(null);
    try {
      const updated = await updateAdminUserRolesRequest(user.id, nextRoles);
      setUsers((prev) => prev.map((item) => (item.id === user.id ? updated : item)));
      setRoleDraftByUser((prev) => ({ ...prev, [updated.id]: [...updated.roles] }));
      setMessage(`Roles actualizados para ${updated.fullName}.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudieron actualizar los roles.");
    } finally {
      setSavingUserId(null);
    }
  };

  if (status === "loading") {
    return <p className="text-sm font-semibold text-[var(--ink-soft)]">Cargando panel admin...</p>;
  }

  if (status === "forbidden") {
    return (
      <div className="lm-card p-6">
        <h1 className="font-[var(--font-sora)] text-2xl">Acceso restringido</h1>
        <p className="mt-2 text-sm text-[var(--ink-soft)]">
          Este módulo solo está habilitado para administradores.
        </p>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="lm-card p-6">
        <h1 className="font-[var(--font-sora)] text-2xl">Panel no disponible</h1>
        <p className="mt-2 text-sm text-[var(--ink-soft)]">{message ?? "Error al cargar el panel admin."}</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <section className="lm-card p-6">
        <h1 className="font-[var(--font-sora)] text-3xl">Administración de usuarios</h1>
        <p className="mt-2 text-sm text-[var(--ink-soft)]">
          Gestiona estado activo e identidades de acceso de cada cuenta.
        </p>

        <div className="mt-4 grid gap-3 md:grid-cols-[2fr,1fr,1fr,auto]">
          <label className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">Buscar</span>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Nombre o correo"
              className="w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm focus:border-[var(--brand)] focus:outline-none"
            />
          </label>

          <label className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">Rol</span>
            <select
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value as RoleFilter)}
              className="w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm focus:border-[var(--brand)] focus:outline-none"
            >
              <option value="all">Todos</option>
              <option value="admin">Admin</option>
              <option value="instructor">Instructor</option>
              <option value="alumno">Alumno</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">Estado</span>
            <select
              value={activeFilter}
              onChange={(event) => setActiveFilter(event.target.value as ActiveFilter)}
              className="w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm focus:border-[var(--brand)] focus:outline-none"
            >
              <option value="all">Todos</option>
              <option value="active">Activos</option>
              <option value="inactive">Inactivos</option>
            </select>
          </label>

          <button
            type="button"
            onClick={() => void onApplyFilters()}
            className="lm-btn lm-btn-primary mt-6 px-4 py-2 text-sm"
          >
            Filtrar
          </button>
        </div>

        {message ? <p className="mt-4 text-xs font-semibold text-[var(--brand)]">{message}</p> : null}
      </section>

      <section className="space-y-3">
        {users.length === 0 ? (
          <article className="lm-card p-5">
            <p className="text-sm text-[var(--ink-soft)]">No hay usuarios para los filtros actuales.</p>
          </article>
        ) : (
          users.map((user) => {
            const roleDraft = roleDraftByUser[user.id] ?? [];
            const isSaving = savingUserId === user.id;

            return (
              <article key={user.id} className="lm-card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold">{user.fullName}</h2>
                    <p className="text-sm text-[var(--ink-soft)]">{user.email}</p>
                    <p className="mt-1 text-xs text-[var(--ink-soft)]">
                      Creado: {new Date(user.createdAt).toLocaleDateString("es-DO")}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => void onToggleStatus(user)}
                    className={`lm-btn px-3 py-1.5 text-xs ${
                      user.isActive ? "lm-btn-secondary" : "lm-btn-primary"
                    } disabled:cursor-not-allowed disabled:opacity-70`}
                  >
                    {isSaving ? "Guardando..." : user.isActive ? "Desactivar usuario" : "Activar usuario"}
                  </button>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {user.roles.map((role) => (
                    <span key={`${user.id}-${role}`} className="rounded-full bg-[var(--brand-soft)] px-3 py-1 text-xs font-semibold text-[var(--brand)]">
                      {roleLabels[role]}
                    </span>
                  ))}
                  {!user.isActive ? (
                    <span className="rounded-full bg-[color:var(--danger)]/10 px-3 py-1 text-xs font-semibold text-[color:var(--danger)]">
                      Inactivo
                    </span>
                  ) : null}
                </div>

                <div className="mt-4 rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">
                    Editar roles
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {roleOrder.map((role) => (
                      <button
                        key={`${user.id}-draft-${role}`}
                        type="button"
                        disabled={isSaving}
                        onClick={() => onToggleRoleDraft(user.id, role)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                          roleDraft.includes(role)
                            ? "border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]"
                            : "border-[var(--line)] bg-white text-[var(--ink-soft)] hover:border-[var(--brand)]"
                        }`}
                      >
                        {roleLabels[role]}
                      </button>
                    ))}
                  </div>

                  <div className="mt-3 flex justify-end">
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => void onSaveRoles(user)}
                      className="lm-btn lm-btn-primary px-3 py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-70"
                    >
                      {isSaving ? "Guardando..." : "Guardar roles"}
                    </button>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </section>
    </div>
  );
}

