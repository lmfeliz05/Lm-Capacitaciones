import type { Metadata } from "next";
import { CourseCard } from "@/components/catalog/course-card";
import { fetchPublicCoursesWithFallback } from "@/lib/courses-api";

export const metadata: Metadata = {
  title: "Catalogo de cursos",
};

export default async function CatalogoPage() {
  const courses = await fetchPublicCoursesWithFallback();

  return (
    <section className="py-8 md:py-10">
      <div className="lm-container">
        <header className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand)]">
            Formacion disponible
          </p>
          <h1 className="mt-2 font-[var(--font-sora)] text-4xl">Catalogo de cursos</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--ink-soft)]">
            Vista inicial del marketplace de LM Capacitaciones. Esta pagina se conectara luego a
            datos reales del backend y filtros por categoria, nivel y precio.
          </p>
        </header>

        <div className="grid gap-4 lg:grid-cols-3">
          {courses.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      </div>
    </section>
  );
}
