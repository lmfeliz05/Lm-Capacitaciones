"use client";

import { useCallback, useEffect, useState } from "react";
import {
  createAdminCategoryRequest,
  fetchAdminCategoriesRequest,
  meRequest,
  updateAdminCategoryRequest,
  updateAdminCategoryStatusRequest,
  type AdminCategoryItem,
} from "@/lib/api-client";

type Status = "loading" | "ready" | "forbidden" | "error";
type ActiveFilter = "all" | "active" | "inactive";

type CategoryDraft = {
  name: string;
  slug: string;
  description: string;
};

export function AdminCategoriesPanel() {
  const [status, setStatus] = useState<Status>("loading");
  const [categories, setCategories] = useState<AdminCategoryItem[]>([]);
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>("all");
  const [draftById, setDraftById] = useState<Record<string, CategoryDraft>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const [newName, setNewName] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  const syncDraft = useCallback((nextCategories: AdminCategoryItem[]) => {
    const nextDraft: Record<string, CategoryDraft> = {};
    nextCategories.forEach((category) => {
      nextDraft[category.id] = {
        name: category.name,
        slug: category.slug,
        description: category.description,
      };
    });
    setDraftById(nextDraft);
  }, []);

  const loadCategories = useCallback(async () => {
    const list = await fetchAdminCategoriesRequest({
      search: search.trim() || undefined,
      isActive:
        activeFilter === "all"
          ? undefined
          : activeFilter === "active"
            ? true
            : false,
    });
    setCategories(list);
    syncDraft(list);
  }, [activeFilter, search, syncDraft]);

  useEffect(() => {
    void meRequest()
      .then(async (me) => {
        if (!me.roles.includes("admin")) {
          setStatus("forbidden");
          return;
        }

        await loadCategories();
        setStatus("ready");
      })
      .catch(() => {
        setStatus("error");
        setMessage("No se pudo cargar el panel de categorías.");
      });
  }, [loadCategories]);

  const onApplyFilters = async () => {
    setMessage(null);
    try {
      await loadCategories();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo filtrar categorías.");
    }
  };

  const onCreateCategory = async () => {
    if (!newName.trim()) {
      setMessage("El nombre de categoría es obligatorio.");
      return;
    }

    setIsCreating(true);
    setMessage(null);
    try {
      await createAdminCategoryRequest({
        name: newName,
        slug: newSlug || undefined,
        description: newDescription || undefined,
      });
      setNewName("");
      setNewSlug("");
      setNewDescription("");
      await loadCategories();
      setMessage("Categoría creada correctamente.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo crear la categoría.");
    } finally {
      setIsCreating(false);
    }
  };

  const onSaveCategory = async (category: AdminCategoryItem) => {
    const draft = draftById[category.id];
    if (!draft) {
      return;
    }

    setSavingId(category.id);
    setMessage(null);
    try {
      const updated = await updateAdminCategoryRequest(category.id, {
        name: draft.name,
        slug: draft.slug,
        description: draft.description,
      });
      setCategories((prev) => prev.map((item) => (item.id === category.id ? updated : item)));
      setDraftById((prev) => ({
        ...prev,
        [category.id]: {
          name: updated.name,
          slug: updated.slug,
          description: updated.description,
        },
      }));
      setMessage(`Categoría actualizada: ${updated.name}.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo actualizar la categoría.");
    } finally {
      setSavingId(null);
    }
  };

  const onToggleStatus = async (category: AdminCategoryItem) => {
    setSavingId(category.id);
    setMessage(null);
    try {
      const updated = await updateAdminCategoryStatusRequest(category.id, !category.isActive);
      setCategories((prev) => prev.map((item) => (item.id === category.id ? updated : item)));
      setDraftById((prev) => ({
        ...prev,
        [category.id]: {
          name: updated.name,
          slug: updated.slug,
          description: updated.description,
        },
      }));
      setMessage(
        updated.isActive
          ? `Categoría activada: ${updated.name}.`
          : `Categoría desactivada: ${updated.name}.`,
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo cambiar el estado.");
    } finally {
      setSavingId(null);
    }
  };

  if (status === "loading") {
    return <p className="text-sm font-semibold text-[var(--ink-soft)]">Cargando panel admin de categorías...</p>;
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
        <p className="mt-2 text-sm text-[var(--ink-soft)]">{message ?? "Error al cargar categorías."}</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <section className="lm-card p-6">
        <h1 className="font-[var(--font-sora)] text-3xl">Administración de categorías</h1>
        <p className="mt-2 text-sm text-[var(--ink-soft)]">
          Crea y gestiona categorías para catálogo y cursos.
        </p>

        <div className="mt-4 grid gap-3 md:grid-cols-[2fr,1fr,auto]">
          <label className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">Buscar</span>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Nombre o slug"
              className="w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm focus:border-[var(--brand)] focus:outline-none"
            />
          </label>
          <label className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">Estado</span>
            <select
              value={activeFilter}
              onChange={(event) => setActiveFilter(event.target.value as ActiveFilter)}
              className="w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm focus:border-[var(--brand)] focus:outline-none"
            >
              <option value="all">Todos</option>
              <option value="active">Activas</option>
              <option value="inactive">Inactivas</option>
            </select>
          </label>
          <button type="button" onClick={() => void onApplyFilters()} className="lm-btn lm-btn-primary mt-6 px-4 py-2 text-sm">
            Filtrar
          </button>
        </div>

        <div className="mt-5 rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">Nueva categoría</p>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            <input
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              placeholder="Nombre"
              className="rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm focus:border-[var(--brand)] focus:outline-none"
            />
            <input
              value={newSlug}
              onChange={(event) => setNewSlug(event.target.value)}
              placeholder="Slug (opcional)"
              className="rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm focus:border-[var(--brand)] focus:outline-none"
            />
            <input
              value={newDescription}
              onChange={(event) => setNewDescription(event.target.value)}
              placeholder="Descripción"
              className="rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm focus:border-[var(--brand)] focus:outline-none"
            />
          </div>
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              disabled={isCreating}
              onClick={() => void onCreateCategory()}
              className="lm-btn lm-btn-primary px-4 py-2 text-xs disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isCreating ? "Creando..." : "Crear categoría"}
            </button>
          </div>
        </div>

        {message ? <p className="mt-4 text-xs font-semibold text-[var(--brand)]">{message}</p> : null}
      </section>

      <section className="space-y-3">
        {categories.length === 0 ? (
          <article className="lm-card p-5">
            <p className="text-sm text-[var(--ink-soft)]">No hay categorías para los filtros actuales.</p>
          </article>
        ) : (
          categories.map((category) => {
            const draft = draftById[category.id];
            const isSaving = savingId === category.id;
            return (
              <article key={category.id} className="lm-card p-5">
                <div className="grid gap-3 md:grid-cols-3">
                  <input
                    value={draft?.name ?? ""}
                    onChange={(event) =>
                      setDraftById((prev) => ({
                        ...prev,
                        [category.id]: {
                          ...(prev[category.id] ?? { name: "", slug: "", description: "" }),
                          name: event.target.value,
                        },
                      }))
                    }
                    className="rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm focus:border-[var(--brand)] focus:outline-none"
                  />
                  <input
                    value={draft?.slug ?? ""}
                    onChange={(event) =>
                      setDraftById((prev) => ({
                        ...prev,
                        [category.id]: {
                          ...(prev[category.id] ?? { name: "", slug: "", description: "" }),
                          slug: event.target.value,
                        },
                      }))
                    }
                    className="rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm focus:border-[var(--brand)] focus:outline-none"
                  />
                  <input
                    value={draft?.description ?? ""}
                    onChange={(event) =>
                      setDraftById((prev) => ({
                        ...prev,
                        [category.id]: {
                          ...(prev[category.id] ?? { name: "", slug: "", description: "" }),
                          description: event.target.value,
                        },
                      }))
                    }
                    className="rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm focus:border-[var(--brand)] focus:outline-none"
                  />
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[var(--brand-soft)] px-3 py-1 text-xs font-semibold text-[var(--brand)]">
                      {category.slug}
                    </span>
                    {!category.isActive ? (
                      <span className="rounded-full bg-[color:var(--danger)]/10 px-3 py-1 text-xs font-semibold text-[color:var(--danger)]">
                        Inactiva
                      </span>
                    ) : (
                      <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent)]">
                        Activa
                      </span>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => void onToggleStatus(category)}
                      className="lm-btn lm-btn-secondary px-3 py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-70"
                    >
                      {isSaving ? "Guardando..." : category.isActive ? "Desactivar" : "Activar"}
                    </button>
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => void onSaveCategory(category)}
                      className="lm-btn lm-btn-primary px-3 py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-70"
                    >
                      {isSaving ? "Guardando..." : "Guardar cambios"}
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

