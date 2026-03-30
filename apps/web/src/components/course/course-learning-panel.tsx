"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  enrollInCourseRequest,
  fetchCourseAccessRequest,
  type CourseProgressResponse,
  updateLessonProgressRequest,
} from "@/lib/api-client";
import { getAccessToken } from "@/lib/auth-client";
import type { PublicSection } from "@/lib/courses-api";

type CourseLearningPanelProps = {
  courseId: string;
  sections: PublicSection[];
};

type LessonItem = PublicSection["lessons"][number] & {
  sectionId: string;
  sectionTitle: string;
  moduleIndex: number;
  lessonIndex: number;
};

type LessonProgressMap = Record<string, CourseProgressResponse["lessons"][number]>;

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api/v1";

export function CourseLearningPanel({ courseId, sections }: CourseLearningPanelProps) {
  const [sectionsState, setSectionsState] = useState<PublicSection[]>(sections);
  const [selectedLessonId, setSelectedLessonId] = useState<string>("");
  const [downloadMessage, setDownloadMessage] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [accessMessage, setAccessMessage] = useState<string | null>(null);
  const [isLoadingAccess, setIsLoadingAccess] = useState(false);
  const [isEnrolling, setIsEnrolling] = useState(false);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [canAccessAll, setCanAccessAll] = useState(false);
  const [courseProgress, setCourseProgress] = useState<CourseProgressResponse | null>(null);
  const [lessonProgressById, setLessonProgressById] = useState<LessonProgressMap>({});
  const [isSavingProgress, setIsSavingProgress] = useState(false);
  const [progressMessage, setProgressMessage] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const lessons = useMemo<LessonItem[]>(() => {
    return sectionsState.flatMap((section, moduleIndex) =>
      section.lessons.map((lesson, lessonIndex) => ({
        ...lesson,
        sectionId: section.id,
        sectionTitle: section.title,
        moduleIndex,
        lessonIndex,
      })),
    );
  }, [sectionsState]);

  const selectedLesson =
    lessons.find((lesson) => lesson.id === selectedLessonId) ?? lessons[0] ?? null;
  const selectedProgress = selectedLesson ? lessonProgressById[selectedLesson.id] : undefined;
  const canAccessSelectedLesson =
    selectedLesson !== null && (selectedLesson.isPreview || canAccessAll);
  const canPlayVideo =
    canAccessSelectedLesson &&
    selectedLesson?.video?.status === "ready" &&
    !!selectedLesson.video.playbackUrl;
  const canTrackProgress = canAccessAll || isEnrolled;
  const hasLockedLessons = lessons.some((lesson) => !lesson.isPreview);

  const applyCourseProgress = useCallback((progress: CourseProgressResponse | null) => {
    setCourseProgress(progress);
    if (!progress) {
      setLessonProgressById({});
      return;
    }

    const nextMap: LessonProgressMap = {};
    progress.lessons.forEach((lessonProgress) => {
      nextMap[lessonProgress.lessonId] = lessonProgress;
    });
    setLessonProgressById(nextMap);
  }, []);

  const loadProtectedAccess = useCallback(async () => {
    const token = getAccessToken();
    if (!token) {
      setIsEnrolled(false);
      setCanAccessAll(false);
      applyCourseProgress(null);
      return;
    }

    setIsLoadingAccess(true);
    setAccessMessage(null);
    try {
      const access = await fetchCourseAccessRequest(courseId);
      setSectionsState(access.sections);
      setIsEnrolled(access.isEnrolled);
      setCanAccessAll(access.canAccessAll);
      applyCourseProgress(access.progress);

      if (access.progress?.lastLessonId) {
        setSelectedLessonId(access.progress.lastLessonId);
      }
    } catch (error) {
      setAccessMessage(error instanceof Error ? error.message : "No se pudo validar acceso al curso.");
    } finally {
      setIsLoadingAccess(false);
    }
  }, [applyCourseProgress, courseId]);

  useEffect(() => {
    setSectionsState(sections);
  }, [sections, courseId]);

  useEffect(() => {
    if (!selectedLessonId && lessons[0]) {
      setSelectedLessonId(lessons[0].id);
      return;
    }

    if (selectedLessonId && !lessons.some((lesson) => lesson.id === selectedLessonId)) {
      setSelectedLessonId(lessons[0]?.id ?? "");
    }
  }, [lessons, selectedLessonId]);

  useEffect(() => {
    void loadProtectedAccess();
  }, [loadProtectedAccess]);

  const persistProgress = useCallback(
    async (
      payload:
        | {
            completed: true;
            lastPositionSeconds?: number;
          }
        | {
            completed?: false;
            lastPositionSeconds: number;
          },
    ) => {
      if (!selectedLesson || !canTrackProgress) {
        return;
      }

      setProgressMessage(null);
      setIsSavingProgress(true);
      try {
        const response = await updateLessonProgressRequest(
          courseId,
          selectedLesson.sectionId,
          selectedLesson.id,
          payload,
        );
        applyCourseProgress(response.courseProgress);
      } catch (error) {
        setProgressMessage(error instanceof Error ? error.message : "No se pudo guardar el progreso.");
      } finally {
        setIsSavingProgress(false);
      }
    },
    [applyCourseProgress, canTrackProgress, courseId, selectedLesson],
  );

  const onEnroll = async () => {
    const token = getAccessToken();
    if (!token) {
      setAccessMessage("Inicia sesión para inscribirte en este curso.");
      return;
    }

    setIsEnrolling(true);
    setAccessMessage(null);
    try {
      await enrollInCourseRequest(courseId);
      await loadProtectedAccess();
      setAccessMessage("Inscripción confirmada. Ya tienes acceso completo al contenido.");
    } catch (error) {
      setAccessMessage(error instanceof Error ? error.message : "No se pudo completar la inscripción.");
    } finally {
      setIsEnrolling(false);
    }
  };

  const onDownloadResource = async (resource: NonNullable<LessonItem["resources"]>[number]) => {
    if (!selectedLesson) {
      return;
    }

    if (!canAccessSelectedLesson) {
      setDownloadMessage("Inscríbete para desbloquear los materiales de esta lección.");
      return;
    }

    const token = getAccessToken();
    if (!token) {
      setDownloadMessage("Inicia sesión para descargar este material.");
      return;
    }

    setIsDownloading(true);
    setDownloadMessage(null);

    try {
      const response = await fetch(
        `${API_URL}/courses/${courseId}/sections/${selectedLesson.sectionId}/lessons/${selectedLesson.id}/resources/${resource.id}/download`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (!response.ok) {
        const raw = await response.text();
        let message = "No se pudo descargar el material.";
        try {
          const parsed = JSON.parse(raw) as { message?: string };
          if (parsed.message) {
            message = parsed.message;
          }
        } catch {
          if (raw.trim()) {
            message = raw;
          }
        }
        throw new Error(message);
      }

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = extractFileName(response) || `${resource.title}.bin`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(objectUrl);
    } catch (error) {
      setDownloadMessage(error instanceof Error ? error.message : "No se pudo descargar el material.");
    } finally {
      setIsDownloading(false);
    }
  };

  if (!selectedLesson) {
    return (
      <section className="lm-card p-6">
        <p className="text-sm text-[var(--ink-soft)]">Este curso aún no tiene lecciones configuradas.</p>
      </section>
    );
  }

  return (
    <section className="grid gap-4 lg:grid-cols-[1.05fr,0.95fr]">
      <article className="lm-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-[var(--font-sora)] text-2xl">Reproductor de clase</h2>
            <p className="mt-1 text-sm text-[var(--ink-soft)]">
              {selectedLesson.sectionTitle} · {selectedLesson.moduleIndex + 1}.{selectedLesson.lessonIndex + 1}
            </p>
            <h3 className="mt-2 text-lg font-semibold">{selectedLesson.title}</h3>
          </div>
          {courseProgress ? (
            <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] px-4 py-2 text-right">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">Progreso curso</p>
              <p className="font-[var(--font-sora)] text-2xl text-[var(--brand)]">{courseProgress.progressPercent}%</p>
            </div>
          ) : null}
        </div>

        {hasLockedLessons && !canAccessAll ? (
          <div className="mt-4 rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] p-4">
            <p className="text-sm font-semibold">Contenido completo bloqueado</p>
            <p className="mt-1 text-xs text-[var(--ink-soft)]">
              Las lecciones no marcadas como preview se desbloquean al inscribirte.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void onEnroll()}
                disabled={isEnrolling || isLoadingAccess}
                className="lm-btn lm-btn-primary px-4 py-2 text-xs disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isEnrolling ? "Procesando..." : "Inscribirme ahora"}
              </button>
            </div>
            {accessMessage ? (
              <p className="mt-2 text-xs font-semibold text-[var(--brand)]">{accessMessage}</p>
            ) : null}
          </div>
        ) : null}

        <div className="mt-4 overflow-hidden rounded-xl border border-[var(--line)] bg-black">
          {canPlayVideo ? (
            <video
              ref={videoRef}
              key={selectedLesson.id}
              controls
              preload="metadata"
              className="h-[320px] w-full object-contain"
              src={selectedLesson.video?.playbackUrl}
              onLoadedMetadata={() => {
                const position = selectedProgress?.lastPositionSeconds ?? 0;
                const player = videoRef.current;
                if (!player || position <= 0) {
                  return;
                }

                const duration = Number.isFinite(player.duration) ? Math.round(player.duration) : 0;
                const safePosition = duration > 0 ? Math.min(position, duration) : position;
                if (safePosition > 0) {
                  player.currentTime = safePosition;
                }
              }}
              onPause={() => {
                if (!canTrackProgress) {
                  return;
                }

                const player = videoRef.current;
                if (!player) {
                  return;
                }

                const position = Math.max(0, Math.round(player.currentTime));
                void persistProgress({ lastPositionSeconds: position });
              }}
              onEnded={() => {
                if (!canTrackProgress) {
                  return;
                }

                const player = videoRef.current;
                const duration = player ? Math.max(0, Math.round(player.duration || 0)) : 0;
                void persistProgress({ completed: true, lastPositionSeconds: duration });
              }}
            />
          ) : (
            <div className="flex h-[320px] items-center justify-center bg-[radial-gradient(circle_at_top,rgba(15,93,143,0.25),rgba(0,0,0,0.78))] p-6 text-center">
              <div>
                <p className="text-lg font-semibold text-white">
                  {canAccessSelectedLesson ? "Video no disponible aún" : "Lección bloqueada"}
                </p>
                <p className="mt-2 text-sm text-white/75">
                  {!canAccessSelectedLesson
                    ? "Inscríbete para desbloquear este capítulo."
                    : selectedLesson.video?.status === "processing"
                      ? "El video está en procesamiento."
                      : "Esta lección aún no tiene video cargado."}
                </p>
              </div>
            </div>
          )}
        </div>

        {canTrackProgress && canAccessSelectedLesson ? (
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] p-3">
            <button
              type="button"
              disabled={isSavingProgress || selectedProgress?.completed}
              onClick={() => void persistProgress({ completed: true })}
              className="lm-btn lm-btn-secondary px-3 py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-70"
            >
              {selectedProgress?.completed
                ? "Lección completada"
                : isSavingProgress
                  ? "Guardando..."
                  : "Marcar como completada"}
            </button>
            <p className="text-xs text-[var(--ink-soft)]">
              {selectedProgress?.lastPositionSeconds
                ? `Última posición guardada: ${selectedProgress.lastPositionSeconds}s`
                : "Aún no hay posición guardada para esta lección."}
            </p>
            {progressMessage ? (
              <p className="w-full text-xs font-semibold text-[color:var(--danger)]">{progressMessage}</p>
            ) : null}
          </div>
        ) : null}

        {canAccessSelectedLesson && (selectedLesson.resources?.length ?? 0) > 0 ? (
          <div className="mt-4 rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] p-4">
            <p className="text-sm font-semibold">Materiales de apoyo</p>
            <div className="mt-3 space-y-2">
              {selectedLesson.resources?.map((resource) => (
                <button
                  key={resource.id}
                  type="button"
                  disabled={isDownloading}
                  onClick={() => void onDownloadResource(resource)}
                  className="flex w-full items-center justify-between rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-left text-sm transition hover:border-[var(--brand)] disabled:cursor-not-allowed disabled:opacity-70"
                >
                  <span className="font-semibold">{resource.title}</span>
                  <span className="text-xs text-[var(--ink-soft)]">{resource.fileType.toUpperCase()}</span>
                </button>
              ))}
            </div>
            {downloadMessage ? (
              <p className="mt-3 text-xs font-semibold text-[color:var(--danger)]">{downloadMessage}</p>
            ) : null}
          </div>
        ) : null}
      </article>

      <aside className="space-y-4">
        <article className="lm-card p-5">
          <h2 className="font-[var(--font-sora)] text-xl">Temario por capítulos</h2>
          <div className="mt-4 space-y-4">
            {sectionsState.map((section, moduleIndex) => (
              <div key={section.id} className="rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] p-3">
                <p className="text-sm font-semibold">
                  Módulo {moduleIndex + 1}: {section.title}
                </p>
                <div className="mt-2 space-y-2">
                  {section.lessons.map((lesson, lessonIndex) => {
                    const lessonProgress = lessonProgressById[lesson.id];
                    const isLocked = !lesson.isPreview && !canAccessAll;

                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => {
                          setSelectedLessonId(lesson.id);
                          setDownloadMessage(null);
                          setProgressMessage(null);
                        }}
                        className={`w-full rounded-lg border px-3 py-2 text-left text-sm transition ${
                          selectedLesson.id === lesson.id
                            ? "border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]"
                            : "border-[var(--line)] bg-white hover:border-[var(--brand)]"
                        }`}
                      >
                        <span className="font-semibold">
                          {moduleIndex + 1}.{lessonIndex + 1} {lesson.title}
                          {isLocked ? (
                            <span className="ml-2 rounded-md bg-[var(--surface-soft)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--ink-soft)]">
                              Bloqueada
                            </span>
                          ) : null}
                          {lessonProgress?.completed ? (
                            <span className="ml-2 rounded-md bg-[var(--brand-soft)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--brand)]">
                              Completada
                            </span>
                          ) : null}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </article>
      </aside>
    </section>
  );
}

function extractFileName(response: Response) {
  const contentDisposition = response.headers.get("content-disposition");
  if (!contentDisposition) {
    return null;
  }

  const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8Match?.[1]) {
    return decodeURIComponent(utf8Match[1].replace(/"/g, ""));
  }

  const plainMatch = contentDisposition.match(/filename="?([^"]+)"?/i);
  return plainMatch?.[1] ?? null;
}

