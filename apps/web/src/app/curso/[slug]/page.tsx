import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { fetchPublicCourseDetailWithFallback } from "@/lib/courses-api";

type CursoPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export async function generateMetadata({ params }: CursoPageProps): Promise<Metadata> {
  const { slug } = await params;
  const course = await fetchPublicCourseDetailWithFallback(slug);

  return {
    title: course?.title ?? "Curso",
  };
}

export default async function CursoPage({ params }: CursoPageProps) {
  const { slug } = await params;
  const course = await fetchPublicCourseDetailWithFallback(slug);

  if (!course) {
    notFound();
  }

  const sections = course.sections ?? [];
  const totalLessons = sections.reduce((count, section) => count + section.lessons.length, 0);
  const totalSeconds = sections.reduce(
    (acc, section) =>
      acc +
      section.lessons.reduce((lessonAcc, lesson) => lessonAcc + (lesson.durationSeconds ?? 0), 0),
    0,
  );
  const hours = Math.max(1, Math.round(totalSeconds / 3600));

  return (
    <section className="py-8 md:py-10">
      <div className="lm-container space-y-6">
        <article className="lm-card p-7 md:p-8">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="rounded-full bg-[var(--brand-soft)] px-3 py-1 text-[var(--brand)]">
              {course.level}
            </span>
            <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[var(--accent)]">
              {hours}h totales
            </span>
          </div>

          <h1 className="mt-4 font-[var(--font-sora)] text-4xl">{course.title}</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--ink-soft)]">{course.description}</p>

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[var(--ink-soft)]">
            <p>Instructor: {course.instructorName || "LM Capacitaciones"}</p>
            <p>Curso con estructura por capitulos y materiales de apoyo.</p>
            <p>{totalLessons} lecciones</p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button className="lm-btn lm-btn-primary px-5 py-3 text-sm">
              Comprar por ${(course.priceCents / 100).toFixed(0)}
            </button>
            <Link href="/login" className="lm-btn lm-btn-secondary px-5 py-3 text-sm">
              Probar con cuenta demo
            </Link>
          </div>
        </article>

        <div className="grid gap-4 lg:grid-cols-[1.05fr,0.95fr]">
          <section className="lm-card p-6">
            <h2 className="font-[var(--font-sora)] text-2xl">Temario por capitulos</h2>
            <div className="mt-4 space-y-4">
              {sections.map((section, moduleIndex) => (
                <article key={section.id} className="rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] p-4">
                  <h3 className="font-semibold">
                    Modulo {moduleIndex + 1}: {section.title}
                  </h3>
                  <ul className="mt-3 space-y-2">
                    {section.lessons.map((lesson, lessonIndex) => (
                      <li key={lesson.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-sm">
                        <span>
                          {moduleIndex + 1}.{lessonIndex + 1} {lesson.title}
                          {lesson.isPreview ? (
                            <span className="ml-2 rounded-md bg-[var(--brand-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--brand)]">
                              Preview
                            </span>
                          ) : null}
                        </span>
                        <span className="font-semibold text-[var(--ink-soft)]">
                          {formatDuration(lesson.durationSeconds)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </section>

          <aside className="space-y-4">
            <article className="lm-card p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">
                Incluye
              </p>
              <ul className="mt-3 space-y-2 text-sm text-[var(--ink-soft)]">
                <li>Videos por capitulos</li>
                <li>Material descargable por leccion</li>
                <li>Seguimiento de avance</li>
                <li>Acceso multiplataforma</li>
              </ul>
            </article>
            <article className="lm-card p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">
                Requisitos
              </p>
              <p className="mt-2 text-sm text-[var(--ink-soft)]">
                Equipo con navegador moderno y enfoque para seguir las actividades semanales.
              </p>
            </article>
          </aside>
        </div>
      </div>
    </section>
  );
}

function formatDuration(seconds: number) {
  const safe = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  const mm = Math.floor(safe / 60)
    .toString()
    .padStart(2, "0");
  const ss = Math.floor(safe % 60)
    .toString()
    .padStart(2, "0");

  return `${mm}:${ss}`;
}
