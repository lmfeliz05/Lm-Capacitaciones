import type { Metadata } from "next";
import { CourseCard } from "@/components/catalog/course-card";
import { fetchPublicCoursesWithFallback } from "@/lib/courses-api";

export const metadata: Metadata = {
  title: "Catálogo de cursos",
};

export default async function CatalogoPage() {
  const courses = await fetchPublicCoursesWithFallback();

  return (
    <section className="py-8 md:py-10">
      <div className="lm-container space-y-6">
        <header className="lm-card-elevated p-6">
          <p className="lm-kicker">Formación disponible</p>
          <h1 className="lm-title mt-3 text-4xl">Catálogo de cursos</h1>
          <p className="lm-subtitle mt-3 max-w-3xl text-sm">
            Selección de programas con enfoque práctico. Esta base evoluciona hacia filtros por
            categoría, nivel, modalidad y precio.
          </p>
        </header>

        <div className="lm-section-grid lm-grid-3">
          {courses.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      </div>
    </section>
  );
}
