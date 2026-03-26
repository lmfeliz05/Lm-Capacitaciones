import Link from "next/link";
import { CourseCard } from "@/components/catalog/course-card";
import { fetchPublicCoursesWithFallback } from "@/lib/courses-api";

const pilares = [
  {
    titulo: "Video por capitulos",
    descripcion:
      "Cada curso se construye por modulos y lecciones para guiar al alumno desde fundamentos hasta practica.",
  },
  {
    titulo: "Materiales descargables",
    descripcion:
      "Adjunta PDF, presentaciones, hojas de trabajo y recursos de apoyo por cada clase.",
  },
  {
    titulo: "Seguimiento real",
    descripcion:
      "Paneles de avance para alumno e instructor con progreso, finalizacion y actividad semanal.",
  },
];

export default async function Home() {
  const courses = await fetchPublicCoursesWithFallback();

  return (
    <div className="py-8 md:py-10">
      <main className="lm-container space-y-10">
        <section className="grid gap-5 lg:grid-cols-[1.15fr,0.85fr]">
          <article className="lm-card overflow-hidden p-7 md:p-10">
            <p className="inline-flex rounded-full bg-[var(--brand-soft)] px-3 py-1 text-xs font-semibold tracking-wide text-[var(--brand)]">
              Primer preview de producto
            </p>
            <h1 className="mt-4 max-w-2xl font-[var(--font-sora)] text-4xl leading-tight tracking-tight md:text-5xl">
              Plataforma de cursos online con enfoque visual, orden y resultados.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-[var(--ink-soft)] md:text-lg">
              LM Capacitaciones integra carga de videos por capitulos, recursos de apoyo,
              panel de instructor y experiencia profesional para alumnos.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/registro" className="lm-btn lm-btn-primary px-5 py-3 text-sm">
                Crear cuenta
              </Link>
              <Link href="/catalogo" className="lm-btn lm-btn-secondary px-5 py-3 text-sm">
                Ver catalogo
              </Link>
            </div>
          </article>

          <article className="grid gap-4">
            <div className="lm-card p-6">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">
                Entregable actual
              </p>
              <p className="mt-2 font-[var(--font-sora)] text-3xl">Preview v0.1</p>
              <p className="mt-2 text-sm text-[var(--ink-soft)]">
                Home, autenticacion, catalogo, detalle de curso, dashboard y configuracion.
              </p>
            </div>
            <div className="lm-card p-6">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">
                Base tecnica
              </p>
              <p className="mt-2 font-[var(--font-sora)] text-3xl">Next.js + NestJS + PostgreSQL</p>
              <p className="mt-2 text-sm text-[var(--ink-soft)]">
                Arquitectura inicial preparada para escalar por fases y cierre al 100%.
              </p>
            </div>
          </article>
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          {pilares.map((item) => (
            <article key={item.titulo} className="lm-card p-6">
              <h2 className="font-[var(--font-sora)] text-xl">{item.titulo}</h2>
              <p className="mt-2 text-sm leading-6 text-[var(--ink-soft)]">{item.descripcion}</p>
            </article>
          ))}
        </section>

        <section>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand)]">
                Cursos destacados
              </p>
              <h3 className="mt-1 font-[var(--font-sora)] text-3xl">Catalogo inicial</h3>
            </div>
            <Link href="/catalogo" className="text-sm font-semibold text-[var(--brand)] hover:underline">
              Ver todos los cursos
            </Link>
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            {courses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
