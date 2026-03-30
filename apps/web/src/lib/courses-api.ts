import { featuredCourses, getCourseBySlug, type Course } from "./mock-courses";

export type PublicLesson = {
  id: string;
  sectionId: string;
  title: string;
  description: string;
  position: number;
  durationSeconds: number;
  isPreview: boolean;
  video?: {
    id: string;
    lessonId: string;
    storageProvider: string;
    playbackUrl: string;
    sourceFilename: string;
    status: string;
  } | null;
  resources?: Array<{
    id: string;
    lessonId: string;
    title: string;
    fileUrl: string;
    fileType: string;
    fileSizeBytes: number | null;
  }>;
};

export type PublicSection = {
  id: string;
  courseId: string;
  title: string;
  position: number;
  lessons: PublicLesson[];
};

export type PublicCourse = {
  id: string;
  instructorId: string;
  instructorName: string;
  title: string;
  slug: string;
  description: string;
  level: string;
  priceCents: number;
  currency: string;
  isPublished: boolean;
  sections?: PublicSection[];
};

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api/v1";

export async function fetchPublicCoursesWithFallback() {
  try {
    const response = await fetch(`${API_URL}/courses/public`, {
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error("Course catalog API is not available.");
    }

    const data = (await response.json()) as PublicCourse[];
    if (!Array.isArray(data) || data.length === 0) {
      return mapMockCourses();
    }

    return data.map(mapApiCourseToCard);
  } catch {
    return mapMockCourses();
  }
}

export async function fetchPublicCourseDetailWithFallback(slug: string) {
  try {
    const response = await fetch(`${API_URL}/courses/public/${slug}`, {
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error("Course detail API is not available.");
    }

    return (await response.json()) as PublicCourse;
  } catch {
    return mapMockCourseDetail(slug);
  }
}

function mapApiCourseToCard(course: PublicCourse) {
  return {
    id: course.id,
    slug: course.slug,
    title: course.title,
    subtitle: course.description,
    instructor: course.instructorName,
    level: normalizeLevel(course.level),
    durationHours: calculateHours(course.sections),
    students: 0,
    rating: 0,
    priceUsd: Math.max(0, Math.floor((course.priceCents ?? 0) / 100)),
    tags: ["Catalogo", "API"],
    modules: [],
  } satisfies Course;
}

function mapMockCourseDetail(slug: string) {
  const course = getCourseBySlug(slug);
  if (!course) {
    return null;
  }

  return {
    id: course.id,
    instructorId: "",
    instructorName: course.instructor,
    title: course.title,
    slug: course.slug,
    description: course.subtitle,
    level: toApiLevel(course.level),
    priceCents: course.priceUsd * 100,
    currency: "USD",
    isPublished: true,
    sections: course.modules.map((module) => ({
      id: module.id,
      courseId: course.id,
      title: module.title,
      position: 1,
      lessons: module.lessons.map((lesson, index) => ({
        id: lesson.id,
        sectionId: module.id,
        title: lesson.title,
        description: "",
        position: index + 1,
        durationSeconds: parseDuration(lesson.duration),
        isPreview: lesson.preview ?? false,
        video: null,
        resources: [],
      })),
    })),
  } satisfies PublicCourse;
}

function mapMockCourses() {
  return featuredCourses;
}

function normalizeLevel(level: string): Course["level"] {
  switch (level) {
    case "advanced":
      return "Avanzado";
    case "intermediate":
      return "Intermedio";
    default:
      return "Básico";
  }
}

function toApiLevel(level: Course["level"]) {
  switch (level) {
    case "Avanzado":
      return "advanced";
    case "Intermedio":
      return "intermediate";
    default:
      return "beginner";
  }
}

function calculateHours(sections?: PublicSection[]) {
  if (!sections?.length) {
    return 0;
  }

  const totalSeconds = sections.reduce(
    (acc, section) =>
      acc + section.lessons.reduce((lessonAcc, lesson) => lessonAcc + lesson.durationSeconds, 0),
    0,
  );

  return Math.max(1, Math.round(totalSeconds / 3600));
}

function parseDuration(raw: string) {
  const parts = raw.split(":").map(Number);
  if (parts.length !== 2) {
    return 0;
  }
  return parts[0] * 60 + parts[1];
}
