export type Lesson = {
  id: string;
  title: string;
  duration: string;
  preview?: boolean;
};

export type CourseModule = {
  id: string;
  title: string;
  lessons: Lesson[];
};

export type Course = {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  instructor: string;
  level: "Básico" | "Intermedio" | "Avanzado";
  durationHours: number;
  students: number;
  rating: number;
  priceUsd: number;
  tags: string[];
  modules: CourseModule[];
};

export const featuredCourses: Course[] = [
  {
    id: "course-1",
    slug: "produccion-audiovisual-desde-cero",
    title: "Producción audiovisual desde cero",
    subtitle: "Planifica, graba y publica cursos profesionales con recursos descargables.",
    instructor: "Luis Martinez",
    level: "Básico",
    durationHours: 14,
    students: 460,
    rating: 4.8,
    priceUsd: 39,
    tags: ["Video", "Educación online", "Producción"],
    modules: [
      {
        id: "m1",
        title: "Fundamentos y estrategia del curso",
        lessons: [
          { id: "l1", title: "Bienvenida y metodología", duration: "08:40", preview: true },
          { id: "l2", title: "Diseño de estructura por capítulos", duration: "12:20" },
          { id: "l3", title: "Checklist de preproducción", duration: "10:05" },
        ],
      },
      {
        id: "m2",
        title: "Grabación y calidad visual",
        lessons: [
          { id: "l4", title: "Set de grabación con bajo presupuesto", duration: "16:15" },
          { id: "l5", title: "Audio claro para clases online", duration: "11:50" },
          { id: "l6", title: "Flujo de edición y exportación", duration: "15:10" },
        ],
      },
    ],
  },
  {
    id: "course-2",
    slug: "diseno-instruccional-para-capacitaciones",
    title: "Diseño instruccional para capacitaciones",
    subtitle: "Crea experiencias de aprendizaje medibles con objetivos y evaluaciones claras.",
    instructor: "Equipo Académico LM",
    level: "Intermedio",
    durationHours: 11,
    students: 292,
    rating: 4.7,
    priceUsd: 49,
    tags: ["Diseño curricular", "Evaluación", "MVP"],
    modules: [
      {
        id: "m3",
        title: "Arquitectura del programa",
        lessons: [
          { id: "l7", title: "Objetivos de aprendizaje accionables", duration: "13:00", preview: true },
          { id: "l8", title: "Secuenciación de contenidos", duration: "11:42" },
        ],
      },
      {
        id: "m4",
        title: "Evaluación y mejora continua",
        lessons: [
          { id: "l9", title: "Rubricas y criterios de avance", duration: "12:55" },
          { id: "l10", title: "Feedback formativo en plataformas online", duration: "09:30" },
        ],
      },
    ],
  },
  {
    id: "course-3",
    slug: "gestion-de-aula-virtual-y-comunidad",
    title: "Gestión de aula virtual y comunidad",
    subtitle: "Mejora participación, retención y resultados en cohorts online.",
    instructor: "Mentoría LM",
    level: "Avanzado",
    durationHours: 9,
    students: 178,
    rating: 4.9,
    priceUsd: 59,
    tags: ["Comunidad", "Mentoría", "Retention"],
    modules: [
      {
        id: "m5",
        title: "Activación de estudiantes",
        lessons: [
          { id: "l11", title: "Onboarding de alumnos", duration: "07:48", preview: true },
          { id: "l12", title: "Ritmo semanal y accountability", duration: "10:34" },
        ],
      },
      {
        id: "m6",
        title: "Métricas de acompañamiento",
        lessons: [
          { id: "l13", title: "Tableros de progreso y alertas", duration: "11:59" },
          { id: "l14", title: "Mejora de finalización por cohort", duration: "12:25" },
        ],
      },
    ],
  },
];

export function getCourseBySlug(slug: string): Course | undefined {
  return featuredCourses.find((course) => course.slug === slug);
}
