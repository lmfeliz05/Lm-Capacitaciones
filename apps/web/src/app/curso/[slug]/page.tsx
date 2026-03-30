import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CourseLearningPanel } from "@/components/course/course-learning-panel";
import { CoursePurchaseActions } from "@/components/course/course-purchase-actions";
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
            <p>Curso con estructura por capítulos y materiales de apoyo.</p>
            <p>{totalLessons} lecciones</p>
          </div>

          <CoursePurchaseActions
            courseId={course.id}
            priceCents={course.priceCents}
            currency={course.currency}
          />
        </article>

        <CourseLearningPanel courseId={course.id} sections={sections} />
      </div>
    </section>
  );
}
