"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchModerationCoursesRequest,
  meRequest,
  moderateCourseRequest,
  type ModerationCourseItem,
} from "@/lib/api-client";

type Status = "loading" | "ready" | "forbidden" | "error";
type WorkflowFilter = "ready_for_review" | "draft" | "published" | "archived";

const workflowLabel: Record<WorkflowFilter, string> = {
  ready_for_review: "Pendiente",
  draft: "Borrador",
  published: "Publicado",
  archived: "Archivado",
};

export function AdminModerationPanel() {
  const [status, setStatus] = useState<Status>("loading");
  const [courses, setCourses] = useState<ModerationCourseItem[]>([]);
  const [search, setSearch] = useState("");
  const [workflowFilter, setWorkflowFilter] = useState<WorkflowFilter>("ready_for_review");
  const [feedbackById, setFeedbackById] = useState<Record<string, string>>({});
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadCourses = useCallback(async () => {
    const list = await fetchModerationCoursesRequest({
      search: search.trim() || undefined,
      status: workflowFilter,
    });
    setCourses(list);
    setFeedbackById((prev) => {
      const next = { ...prev };
      list.forEach((course) => {
        if (next[course.id] === undefined) {
          next[course.id] = course.reviewFeedback ?? "";
        }
      });
      return next;
    });
  }, [search, workflowFilter]);

  useEffect(() => {
    void meRequest()
      .then(async (me) => {
        if (!me.roles.includes("admin")) {
          setStatus("forbidden");
          return;
        }

        await loadCourses();
        setStatus("ready");
      })
      .catch(() => {
        setStatus("error");
        setMessage("No se pudo cargar el módulo de moderación.");
      });
  }, [loadCourses]);

  const onApplyFilters = async () => {
    setMessage(null);
    try {
      await loadCourses();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo filtrar cursos.");
    }
  };

  const onModerate = async (
    course: ModerationCourseItem,
    action: "approve" | "request_changes" | "archive",
  ) => {
    const feedback = feedbackById[course.id]?.trim();
    if (action === "request_changes" && (!feedback || feedback.length < 4)) {
      setMessage("Debes escribir feedback para solicitar cambios.");
      return;
    }

    setProcessingId(course.id);
    setMessage(null);
    try {
      await moderateCourseRequest(course.id, {
        action,
        feedback: feedback || undefined,
      });
      await loadCourses();
      setMessage("Moderación aplicada correctamente.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo moderar el curso.");
    } finally {
      setProcessingId(null);
    }
  };

  if (status === "loading") {
    return <p className="text-sm font-semibold text-[var(--ink-soft)]">Cargando moderación de cursos...</p>;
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
        <h1 className="font-[var(--font-sora)] text-2xl">Módulo no disponible</h1>
        <p className="mt-2 text-sm text-[var(--ink-soft)]">{message ?? "Error al cargar moderación."}</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <section className="lm-card p-6">
        <h1 className="font-[var(--font-sora)] text-3xl">Moderación de cursos</h1>
        <p className="mt-2 text-sm text-[var(--ink-soft)]">
          Revisa cursos y decide su publicación, ajustes o archivo.
        </p>

        <div className="mt-4 grid gap-3 md:grid-cols-[2fr,1fr,auto]">
          <label className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">Buscar</span>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Título, slug o instructor"
              className="w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm focus:border-[var(--brand)] focus:outline-none"
            />
          </label>
          <label className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">Estado</span>
            <select
              value={workflowFilter}
              onChange={(event) => setWorkflowFilter(event.target.value as WorkflowFilter)}
              className="w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm focus:border-[var(--brand)] focus:outline-none"
            >
              <option value="ready_for_review">Pendientes</option>
              <option value="draft">Borrador</option>
              <option value="published">Publicados</option>
              <option value="archived">Archivados</option>
            </select>
          </label>
          <button type="button" onClick={() => void onApplyFilters()} className="lm-btn lm-btn-primary mt-6 px-4 py-2 text-sm">
            Filtrar
          </button>
        </div>

        {message ? <p className="mt-4 text-xs font-semibold text-[var(--brand)]">{message}</p> : null}
      </section>

      <section className="space-y-3">
        {courses.length === 0 ? (
          <article className="lm-card p-5">
            <p className="text-sm text-[var(--ink-soft)]">No hay cursos para el estado seleccionado.</p>
          </article>
        ) : (
          courses.map((course) => {
            const isProcessing = processingId === course.id;
            return (
              <article key={course.id} className="lm-card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold">{course.title}</h2>
                    <p className="mt-1 text-sm text-[var(--ink-soft)]">
                      Instructor: {course.instructorName} · Categoría: {course.category}
                    </p>
                    <p className="mt-1 text-xs text-[var(--ink-soft)]">Slug: {course.slug}</p>
                  </div>
                  <span className="rounded-full bg-[var(--brand-soft)] px-3 py-1 text-xs font-semibold text-[var(--brand)]">
                    {workflowLabel[course.workflowStatus]}
                  </span>
                </div>

                <p className="mt-3 text-sm text-[var(--ink-soft)]">{course.description}</p>

                <div className="mt-4">
                  <label className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">
                    Feedback de moderación
                  </label>
                  <textarea
                    value={feedbackById[course.id] ?? ""}
                    onChange={(event) =>
                      setFeedbackById((prev) => ({ ...prev, [course.id]: event.target.value }))
                    }
                    rows={3}
                    className="mt-2 w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm focus:border-[var(--brand)] focus:outline-none"
                    placeholder="Comentario para instructor o registro interno"
                  />
                </div>

                <div className="mt-4 flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => void onModerate(course, "request_changes")}
                    className="lm-btn lm-btn-secondary px-3 py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {isProcessing ? "Procesando..." : "Solicitar cambios"}
                  </button>
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => void onModerate(course, "archive")}
                    className="lm-btn lm-btn-secondary px-3 py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {isProcessing ? "Procesando..." : "Archivar"}
                  </button>
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => void onModerate(course, "approve")}
                    className="lm-btn lm-btn-primary px-3 py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {isProcessing ? "Procesando..." : "Aprobar y publicar"}
                  </button>
                </div>
              </article>
            );
          })
        )}
      </section>
    </div>
  );
}

