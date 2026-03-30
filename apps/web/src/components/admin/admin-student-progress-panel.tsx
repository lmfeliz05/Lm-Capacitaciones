"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  fetchStudentProgressReportRequest,
  meRequest,
  type StudentProgressReportResponse,
} from "@/lib/api-client";

type Status = "loading" | "ready" | "forbidden" | "error";

export function AdminStudentProgressPanel() {
  const [status, setStatus] = useState<Status>("loading");
  const [courseId, setCourseId] = useState("");
  const [search, setSearch] = useState("");
  const [report, setReport] = useState<StudentProgressReportResponse | null>(null);
  const [loadingReport, setLoadingReport] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const loadReport = useCallback(async () => {
    setLoadingReport(true);
    try {
      const nextReport = await fetchStudentProgressReportRequest({
        courseId: courseId.trim() || undefined,
        search: search.trim() || undefined,
      });
      setReport(nextReport);
    } finally {
      setLoadingReport(false);
    }
  }, [courseId, search]);

  useEffect(() => {
    void meRequest()
      .then(async (me) => {
        if (!me.roles.includes("admin")) {
          setStatus("forbidden");
          return;
        }

        await loadReport();
        setStatus("ready");
      })
      .catch((error) => {
        setStatus("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "No se pudo cargar el reporte de avance.",
        );
      });
  }, [loadReport]);

  const summaryCards = useMemo(() => {
    if (!report) {
      return [];
    }

    return [
      {
        label: "Inscripciónes",
        value: report.summary.enrollments.toLocaleString("es-DO"),
      },
      {
        label: "Cursos completados",
        value: report.summary.completedEnrollments.toLocaleString("es-DO"),
      },
      {
        label: "Avance promedio",
        value: `${report.summary.averageProgressPercent}%`,
      },
    ];
  }, [report]);

  const onApplyFilters = async () => {
    setMessage(null);
    try {
      await loadReport();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "No se pudo actualizar el reporte.",
      );
    }
  };

  if (status === "loading") {
    return <p className="text-sm font-semibold text-[var(--ink-soft)]">Cargando reporte de avance...</p>;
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
        <h1 className="font-[var(--font-sora)] text-2xl">Reporte no disponible</h1>
        <p className="mt-2 text-sm text-[var(--ink-soft)]">
          {message ?? "Error al cargar el reporte de avance."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <section className="lm-card p-6">
        <h1 className="font-[var(--font-sora)] text-3xl">Reporte de avance de alumnos</h1>
        <p className="mt-2 text-sm text-[var(--ink-soft)]">
          Monitorea progreso por alumno, curso y actividad reciente.
        </p>

        <div className="mt-4 grid gap-3 md:grid-cols-[2fr,2fr,auto]">
          <label className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">Curso (ID)</span>
            <input
              value={courseId}
              onChange={(event) => setCourseId(event.target.value)}
              placeholder="Filtrar por id de curso"
              className="w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm focus:border-[var(--brand)] focus:outline-none"
            />
          </label>

          <label className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">Buscar</span>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Alumno, correo o curso"
              className="w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm focus:border-[var(--brand)] focus:outline-none"
            />
          </label>

          <button
            type="button"
            onClick={() => void onApplyFilters()}
            disabled={loadingReport}
            className="lm-btn lm-btn-primary mt-6 px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-70"
          >
            {loadingReport ? "Consultando..." : "Aplicar filtros"}
          </button>
        </div>

        {message ? <p className="mt-4 text-xs font-semibold text-[var(--brand)]">{message}</p> : null}
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {summaryCards.map((card) => (
          <article key={card.label} className="lm-card p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">{card.label}</p>
            <p className="mt-2 font-[var(--font-sora)] text-3xl">{card.value}</p>
          </article>
        ))}
      </section>

      <section className="space-y-3">
        {report?.rows.length ? (
          report.rows.map((row) => (
            <article key={row.enrollmentId} className="lm-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">{row.studentName}</h2>
                  <p className="text-sm text-[var(--ink-soft)]">{row.studentEmail}</p>
                  <p className="mt-1 text-xs text-[var(--ink-soft)]">
                    Curso: {row.courseTitle}
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-lg font-bold text-[var(--brand)]">{row.progressPercent}%</p>
                  <p className="text-xs text-[var(--ink-soft)]">
                    {row.completedLessons}/{row.totalLessons} lecciones
                  </p>
                </div>
              </div>

              <div className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--line)]">
                <div
                  className="h-full rounded-full bg-[linear-gradient(90deg,var(--brand),var(--accent))]"
                  style={{ width: `${row.progressPercent}%` }}
                />
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-soft)]">
                <p>Inscripción: {new Date(row.enrolledAt).toLocaleDateString("es-DO")}</p>
                <p>
                  Última actividad:{" "}
                  {row.lastActivityAt
                    ? new Date(row.lastActivityAt).toLocaleDateString("es-DO")
                    : "Sin actividad"}
                </p>
                <span
                  className={`rounded-full px-3 py-1 font-semibold ${
                    row.isCompleted
                      ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "bg-[var(--brand-soft)] text-[var(--brand)]"
                  }`}
                >
                  {row.isCompleted ? "Completado" : "En progreso"}
                </span>
              </div>
            </article>
          ))
        ) : (
          <article className="lm-card p-5">
            <p className="text-sm text-[var(--ink-soft)]">No hay avances para los filtros seleccionados.</p>
          </article>
        )}
      </section>
    </div>
  );
}

