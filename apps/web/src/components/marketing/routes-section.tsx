import Link from "next/link";

const learningRoutes = [
  {
    title: "Ruta Data Analyst",
    summary: "Power BI, SQL y modelado enfocados en dashboards de negocio.",
    duration: "42 horas",
    chapters: "38 capítulos",
  },
  {
    title: "Ruta Cloud Data Engineer",
    summary: "Pipelines, orquestación, calidad y gobierno de datos en Azure.",
    duration: "55 horas",
    chapters: "44 capítulos",
  },
  {
    title: "Ruta Liderazgo Técnico",
    summary: "Planificación, comunicación y gestión de equipos de alto rendimiento.",
    duration: "24 horas",
    chapters: "20 capítulos",
  },
];

export function RoutesSection() {
  return (
    <section>
      <div className="mb-5 flex items-end justify-between gap-3">
        <div>
          <p className="lm-kicker">Rutas recomendadas</p>
          <h2 className="lm-title mt-2 text-3xl">Programas con estructura por objetivos</h2>
        </div>
        <Link href="/catalogo" className="hidden text-sm font-semibold text-[var(--brand-strong)] hover:underline md:inline">
          Ver rutas completas
        </Link>
      </div>

      <div className="lm-section-grid lm-grid-3">
        {learningRoutes.map((route, index) => (
          <article
            key={route.title}
            className={`lm-card-elevated lm-route-card p-6 transition hover:-translate-y-1 ${
              index === 1 ? "lm-reveal-delay-1" : index === 2 ? "lm-reveal-delay-2" : ""
            } lm-reveal`}
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="lm-route-index">{index + 1}</span>
              <span className="rounded-full bg-[var(--surface-soft)] px-3 py-1 text-xs font-semibold text-[var(--ink-soft)]">
                Ruta guiada
              </span>
            </div>

            <h3 className="font-[var(--font-sora)] text-xl">{route.title}</h3>
            <p className="mt-2 text-sm leading-6 text-[var(--ink-soft)]">{route.summary}</p>
            <div className="mt-4 flex gap-2 text-xs font-semibold">
              <span className="rounded-full bg-[var(--brand-soft)] px-3 py-1 text-[var(--brand-strong)]">
                {route.duration}
              </span>
              <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[var(--accent)]">
                {route.chapters}
              </span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
