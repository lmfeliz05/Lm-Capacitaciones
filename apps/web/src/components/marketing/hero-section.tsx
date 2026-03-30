import Link from "next/link";

const highlights = [
  "Cursos estructurados por módulos y capítulos",
  "Carga de videos, recursos y material descargable",
  "Monitoreo de avance para alumno e instructor",
  "Flujo editorial con revisión y publicación",
];

const heroStats = [
  { label: "Cursos activos", value: "120+" },
  { label: "Capítulos publicados", value: "2,800+" },
  { label: "Tasa de finalización", value: "74%" },
  { label: "Equipos capacitados", value: "35" },
];

const activityFeed = [
  { title: "Curso aprobado para publicación", detail: "Power BI desde cero", percent: "100%" },
  { title: "Nuevos alumnos inscritos hoy", detail: "Ruta Data Analyst", percent: "+48" },
  { title: "Lecciones completadas", detail: "Cohorte marzo", percent: "81%" },
];

export function HeroSection() {
  return (
    <section className="grid gap-4 lg:grid-cols-[1.1fr,0.9fr]">
      <article className="lm-hero-shell lm-reveal">
        <p className="lm-kicker">LM Capacitaciones</p>
        <h1 className="lm-title mt-4 text-4xl md:text-5xl">
          Plataforma de formación online con foco en calidad académica y ejecución real.
        </h1>
        <p className="lm-subtitle mt-4 max-w-2xl text-base md:text-lg">
          Diseña experiencias de aprendizaje profesionales, vende programas por cursos
          y mantén control total del progreso con paneles listos para operar.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/registro" className="lm-btn lm-btn-primary px-5 py-3 text-sm">
            Crear cuenta
          </Link>
          <Link href="/catalogo" className="lm-btn lm-btn-secondary px-5 py-3 text-sm">
            Ver catálogo
          </Link>
        </div>

        <div className="mt-6 grid gap-2 sm:grid-cols-2">
          {highlights.map((item, index) => (
            <p
              key={item}
              className={`rounded-lg border border-[var(--line)] bg-white/80 px-3 py-2 text-sm ${
                index % 2 === 0 ? "lm-reveal-delay-1" : "lm-reveal-delay-2"
              } lm-reveal`}
            >
              {item}
            </p>
          ))}
        </div>
      </article>

      <article className="space-y-4">
        <div className="lm-hero-showcase p-5 lm-reveal lm-reveal-delay-1">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">Control center LM</p>
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#8fe9ca]">
              <span className="lm-dot-live lm-pulse" />
              En vivo
            </span>
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="lm-mini-kpi">
              <p className="lm-mini-kpi-value">+18%</p>
              <p className="mt-1 text-xs text-white/70">Crecimiento semanal</p>
            </div>
            <div className="lm-mini-kpi">
              <p className="lm-mini-kpi-value">92%</p>
              <p className="mt-1 text-xs text-white/70">Satisfacción general</p>
            </div>
          </div>

          <div className="mt-3 space-y-2">
            {activityFeed.map((item, index) => (
              <div
                key={item.title}
                className={`lm-stream-card lm-reveal ${
                  index === 1 ? "lm-reveal-delay-1" : index === 2 ? "lm-reveal-delay-2" : ""
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold">{item.title}</p>
                    <p className="text-xs text-white/70">{item.detail}</p>
                  </div>
                  <p className="text-sm font-bold text-[#8fe9ca]">{item.percent}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lm-card-elevated p-5 lm-reveal lm-reveal-delay-2">
          <p className="text-xs font-extrabold uppercase tracking-[0.08em] text-[var(--ink-soft)]">
            Indicadores clave
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {heroStats.map((stat) => (
              <div key={stat.label} className="lm-stat-tile">
                <p className="lm-stat-value">{stat.value}</p>
                <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </article>
    </section>
  );
}
