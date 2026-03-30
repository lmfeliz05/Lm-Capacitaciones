"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  fetchSalesByCourseReportRequest,
  meRequest,
  type SalesByCourseReportResponse,
} from "@/lib/api-client";

type Status = "loading" | "ready" | "forbidden" | "error";

function formatMoney(cents: number) {
  const amount = cents / 100;
  return new Intl.NumberFormat("es-DO", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(amount);
}

export function AdminSalesReportPanel() {
  const [status, setStatus] = useState<Status>("loading");
  const [courseId, setCourseId] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [report, setReport] = useState<SalesByCourseReportResponse | null>(null);
  const [loadingReport, setLoadingReport] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const loadReport = useCallback(async () => {
    setLoadingReport(true);
    const from = fromDate ? `${fromDate}T00:00:00.000Z` : undefined;
    const to = toDate ? `${toDate}T23:59:59.999Z` : undefined;

    try {
      const nextReport = await fetchSalesByCourseReportRequest({
        courseId: courseId.trim() || undefined,
        from,
        to,
      });
      setReport(nextReport);
    } finally {
      setLoadingReport(false);
    }
  }, [courseId, fromDate, toDate]);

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
            : "No se pudo cargar el reporte de ventas.",
        );
      });
  }, [loadReport]);

  const summaryCards = useMemo(() => {
    if (!report) {
      return [];
    }

    return [
      {
        label: "Cursos con ventas",
        value: report.summary.courses.toLocaleString("es-DO"),
      },
      {
        label: "Órdenes pagadas",
        value: report.summary.ordersPaid.toLocaleString("es-DO"),
      },
      {
        label: "Alumnos compradores",
        value: report.summary.studentsPaid.toLocaleString("es-DO"),
      },
      {
        label: "Ingreso bruto",
        value: formatMoney(report.summary.grossRevenueCents),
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
    return <p className="text-sm font-semibold text-[var(--ink-soft)]">Cargando reporte de ventas...</p>;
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
          {message ?? "Error al cargar el reporte de ventas."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <section className="lm-card p-6">
        <h1 className="font-[var(--font-sora)] text-3xl">Reporte de ventas por curso</h1>
        <p className="mt-2 text-sm text-[var(--ink-soft)]">
          Mide órdenes pagadas, alumnos compradores e ingresos por cada curso.
        </p>

        <div className="mt-4 grid gap-3 md:grid-cols-[2fr,1fr,1fr,auto]">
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
            <span className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">Desde</span>
            <input
              type="date"
              value={fromDate}
              onChange={(event) => setFromDate(event.target.value)}
              className="w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm focus:border-[var(--brand)] focus:outline-none"
            />
          </label>

          <label className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">Hasta</span>
            <input
              type="date"
              value={toDate}
              onChange={(event) => setToDate(event.target.value)}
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

      <section className="grid gap-4 md:grid-cols-4">
        {summaryCards.map((card) => (
          <article key={card.label} className="lm-card p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">{card.label}</p>
            <p className="mt-2 font-[var(--font-sora)] text-3xl">{card.value}</p>
          </article>
        ))}
      </section>

      <section className="lm-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full border-collapse">
            <thead className="bg-[var(--surface-soft)]">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">
                  Curso
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">
                  Órdenes pagadas
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">
                  Alumnos
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">
                  Ingreso bruto
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">
                  Última venta
                </th>
              </tr>
            </thead>
            <tbody>
              {report?.rows.length ? (
                report.rows.map((row) => (
                  <tr key={row.courseId} className="border-t border-[var(--line)]">
                    <td className="px-4 py-3">
                      <p className="text-sm font-semibold">{row.courseTitle}</p>
                      <p className="text-xs text-[var(--ink-soft)]">{row.courseSlug}</p>
                    </td>
                    <td className="px-4 py-3 text-sm">{row.ordersPaid.toLocaleString("es-DO")}</td>
                    <td className="px-4 py-3 text-sm">{row.studentsPaid.toLocaleString("es-DO")}</td>
                    <td className="px-4 py-3 text-sm font-semibold">
                      {formatMoney(row.grossRevenueCents)}
                    </td>
                    <td className="px-4 py-3 text-sm text-[var(--ink-soft)]">
                      {row.lastSaleAt
                        ? new Date(row.lastSaleAt).toLocaleDateString("es-DO")
                        : "Sin ventas"}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-sm text-[var(--ink-soft)]"
                  >
                    No hay ventas para los filtros seleccionados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

