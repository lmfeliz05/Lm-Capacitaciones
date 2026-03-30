import Link from "next/link";
import type { Course } from "@/lib/mock-courses";

type CourseCardProps = {
  course: Course;
};

export function CourseCard({ course }: CourseCardProps) {
  return (
    <article className="lm-card-elevated lm-course-card flex h-full flex-col p-5 transition hover:-translate-y-0.5">
      <div className="mb-4 flex flex-wrap items-center gap-2 text-xs font-semibold">
        <span className="rounded-full bg-[var(--brand-soft)] px-3 py-1 text-[var(--brand-strong)]">
          {course.level}
        </span>
        <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[var(--accent)]">
          {course.durationHours}h total
        </span>
      </div>

      <h2 className="font-[var(--font-sora)] text-2xl leading-tight">{course.title}</h2>
      <p className="mt-2 text-sm leading-6 text-[var(--ink-soft)]">{course.subtitle}</p>

      <div className="mt-4 space-y-1 text-sm text-[var(--ink-soft)]">
        <p>Instructor: {course.instructor}</p>
        <p>
          {course.students} estudiantes - {course.rating.toFixed(1)} / 5
        </p>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {course.tags.map((tag) => (
          <span
            key={tag}
            className="rounded-md border border-[var(--line)] bg-white/85 px-2 py-1 text-xs font-semibold"
          >
            {tag}
          </span>
        ))}
      </div>

      <div className="mt-auto flex items-end justify-between pt-6">
        <p className="font-[var(--font-sora)] text-2xl">
          ${course.priceUsd}
          <span className="ml-1 text-sm font-semibold text-[var(--ink-soft)]">USD</span>
        </p>
        <Link href={`/curso/${course.slug}`} className="lm-btn lm-btn-primary px-4 py-2 text-sm">
          Ver curso
        </Link>
      </div>
    </article>
  );
}
