import Link from "next/link";
import { CourseCard } from "@/components/catalog/course-card";
import type { Course } from "@/lib/mock-courses";

type FeaturedCoursesSectionProps = {
  courses: Course[];
};

export function FeaturedCoursesSection({ courses }: FeaturedCoursesSectionProps) {
  return (
    <section>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="lm-kicker">Cursos destacados</p>
          <h2 className="lm-title mt-2 text-3xl">Catálogo en crecimiento</h2>
          <p className="lm-subtitle mt-2 text-sm">
            Programas listos para iniciar hoy, con videos por capítulos y materiales de apoyo.
          </p>
        </div>
        <Link href="/catalogo" className="text-sm font-semibold text-[var(--brand-strong)] hover:underline">
          Ver todos los cursos
        </Link>
      </div>

      <div className="lm-section-grid lm-grid-3">
        {courses.map((course, index) => (
          <div
            key={course.id}
            className={`lm-reveal ${
              index === 1 ? "lm-reveal-delay-1" : index === 2 ? "lm-reveal-delay-2" : ""
            }`}
          >
            <CourseCard course={course} />
          </div>
        ))}
      </div>

      <article className="lm-card-elevated mt-5 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold">¿Quieres publicar tu propio curso en LM?</p>
            <p className="mt-1 text-sm text-[var(--ink-soft)]">
              Activa perfil instructor y comienza a cargar capítulos, videos y recursos.
            </p>
          </div>
          <Link href="/registro" className="lm-btn lm-btn-primary px-4 py-2 text-sm">
            Empezar como instructor
          </Link>
        </div>
      </article>
    </section>
  );
}
