"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { clearSession, getStoredUser, type SessionUser } from "@/lib/auth-client";
import {
  downloadCourseCertificateRequest,
  fetchAdminCategoriesRequest,
  fetchAdminUsersRequest,
  fetchManageCoursesRequest,
  fetchModerationCoursesRequest,
  fetchMyEnrollmentsRequest,
  fetchMyOrdersRequest,
  fetchSalesByCourseReportRequest,
  fetchStudentProgressReportRequest,
  meRequest,
  submitCourseForReviewRequest,
  type EnrollmentItem,
  type ManageCourseItem,
  type ModerationCourseItem,
  type PaymentOrderItem,
} from "@/lib/api-client";

type Status = "loading" | "ready" | "error" | "guest";
type LoadState = "idle" | "loading" | "ready" | "error";
type PanelRole = "alumno" | "instructor" | "admin";
type WorkflowStatus = "draft" | "ready_for_review" | "published" | "archived";

function formatMoney(cents: number) {
  return new Intl.NumberFormat("es-DO", { style: "currency", currency: "USD" }).format(cents / 100);
}

function defaultRole(roles: string[]): PanelRole {
  if (roles.includes("admin")) return "admin";
  if (roles.includes("instructor")) return "instructor";
  return "alumno";
}

function roleFromQuery(value: string | null): PanelRole | null {
  if (value === "admin" || value === "instructor" || value === "alumno") return value;
  return null;
}

function workflowLabel(status: WorkflowStatus) {
  if (status === "ready_for_review") return "En revisión";
  if (status === "published") return "Publicado";
  if (status === "archived") return "Archivado";
  return "Borrador";
}

function workflowClass(status: WorkflowStatus) {
  if (status === "ready_for_review") return "lm-status-pill lm-status-pill--review";
  if (status === "published") return "lm-status-pill lm-status-pill--published";
  if (status === "archived") return "lm-status-pill lm-status-pill--archived";
  return "lm-status-pill lm-status-pill--draft";
}

export function DashboardOverview() {
  const [user, setUser] = useState<SessionUser | null>(() => getStoredUser());
  const [status, setStatus] = useState<Status>(() => (getStoredUser() ? "loading" : "guest"));
  const [error, setError] = useState<string | null>(null);
  const [activeRole, setActiveRole] = useState<PanelRole>(() => defaultRole(getStoredUser()?.roles ?? []));

  const [studentState, setStudentState] = useState<LoadState>("idle");
  const [studentError, setStudentError] = useState<string | null>(null);
  const [enrollments, setEnrollments] = useState<EnrollmentItem[]>([]);
  const [orders, setOrders] = useState<PaymentOrderItem[]>([]);
  const [certificateMessage, setCertificateMessage] = useState<string | null>(null);
  const [downloadingCertificateId, setDownloadingCertificateId] = useState<string | null>(null);

  const [instructorState, setInstructorState] = useState<LoadState>("idle");
  const [instructorError, setInstructorError] = useState<string | null>(null);
  const [instructorMessage, setInstructorMessage] = useState<string | null>(null);
  const [submittingCourseId, setSubmittingCourseId] = useState<string | null>(null);
  const [manageCourses, setManageCourses] = useState<ManageCourseItem[]>([]);

  const [adminState, setAdminState] = useState<LoadState>("idle");
  const [adminError, setAdminError] = useState<string | null>(null);
  const [adminUsersTotal, setAdminUsersTotal] = useState(0);
  const [adminUsersActive, setAdminUsersActive] = useState(0);
  const [adminCategoriesActive, setAdminCategoriesActive] = useState(0);
  const [adminPendingModeration, setAdminPendingModeration] = useState<ModerationCourseItem[]>([]);
  const [adminRevenue, setAdminRevenue] = useState(0);
  const [adminAvgProgress, setAdminAvgProgress] = useState(0);

  const loadStudent = useCallback(async () => {
    setStudentState("loading");
    setStudentError(null);
    try {
      const [nextEnrollments, nextOrders] = await Promise.all([
        fetchMyEnrollmentsRequest(),
        fetchMyOrdersRequest(),
      ]);
      setEnrollments(nextEnrollments);
      setOrders(nextOrders);
      setStudentState("ready");
    } catch (requestError) {
      setStudentError(requestError instanceof Error ? requestError.message : "Error cargando panel alumno.");
      setStudentState("error");
    }
  }, []);

  const loadInstructor = useCallback(async () => {
    setInstructorState("loading");
    setInstructorError(null);
    try {
      setManageCourses(await fetchManageCoursesRequest(true));
      setInstructorState("ready");
    } catch (requestError) {
      setInstructorError(requestError instanceof Error ? requestError.message : "Error cargando panel instructor.");
      setInstructorState("error");
    }
  }, []);

  const loadAdmin = useCallback(async () => {
    setAdminState("loading");
    setAdminError(null);
    try {
      const [users, categories, moderation, sales, progress] = await Promise.all([
        fetchAdminUsersRequest(),
        fetchAdminCategoriesRequest({ isActive: true }),
        fetchModerationCoursesRequest({ status: "ready_for_review" }),
        fetchSalesByCourseReportRequest(),
        fetchStudentProgressReportRequest(),
      ]);
      setAdminUsersTotal(users.length);
      setAdminUsersActive(users.filter((item) => item.isActive).length);
      setAdminCategoriesActive(categories.length);
      setAdminPendingModeration(moderation);
      setAdminRevenue(sales.summary.grossRevenueCents);
      setAdminAvgProgress(progress.summary.averageProgressPercent);
      setAdminState("ready");
    } catch (requestError) {
      setAdminError(requestError instanceof Error ? requestError.message : "Error cargando panel admin.");
      setAdminState("error");
    }
  }, []);

  useEffect(() => {
    if (status !== "loading" || !user) return;
    void meRequest()
      .then((me) => {
        const nextUser = { sub: me.sub, email: me.email, fullName: me.fullName, roles: me.roles };
        setUser(nextUser);
        setActiveRole(defaultRole(nextUser.roles));
        setStatus("ready");
      })
      .catch((requestError) => {
        setError(requestError instanceof Error ? requestError.message : "Sesión inválida.");
        setStatus("error");
      });
  }, [status, user]);

  useEffect(() => {
    if (!user) return;
    if (typeof window === "undefined") return;

    const applyRoleFromUrl = () => {
      const requestedRole = roleFromQuery(new URLSearchParams(window.location.search).get("rol"));
      if (requestedRole && user.roles.includes(requestedRole)) {
        setActiveRole(requestedRole);
        return;
      }
      setActiveRole(defaultRole(user.roles));
    };

    applyRoleFromUrl();
    window.addEventListener("popstate", applyRoleFromUrl);
    return () => window.removeEventListener("popstate", applyRoleFromUrl);
  }, [user]);

  useEffect(() => {
    if (status !== "ready" || !user) return;
    if (activeRole === "alumno" && user.roles.includes("alumno") && studentState === "idle") void loadStudent();
    if (activeRole === "instructor" && user.roles.includes("instructor") && instructorState === "idle") void loadInstructor();
    if (activeRole === "admin" && user.roles.includes("admin") && adminState === "idle") void loadAdmin();
  }, [activeRole, adminState, instructorState, loadAdmin, loadInstructor, loadStudent, status, studentState, user]);

  const onDownloadCertificate = async (courseId: string) => {
    setCertificateMessage(null);
    setDownloadingCertificateId(courseId);
    try {
      const certificate = await downloadCourseCertificateRequest(courseId);
      const objectUrl = URL.createObjectURL(certificate.blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = certificate.fileName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(objectUrl);
      setCertificateMessage("Certificado descargado correctamente.");
    } catch (downloadError) {
      setCertificateMessage(downloadError instanceof Error ? downloadError.message : "No se pudo descargar el certificado.");
    } finally {
      setDownloadingCertificateId(null);
    }
  };

  const onSubmitReview = async (courseId: string) => {
    setSubmittingCourseId(courseId);
    setInstructorMessage(null);
    try {
      const updated = await submitCourseForReviewRequest(courseId);
      setManageCourses((prev) => prev.map((item) => (item.id === courseId ? { ...item, ...updated } : item)));
      setInstructorMessage("Curso enviado a revisión.");
    } catch (requestError) {
      setInstructorMessage(requestError instanceof Error ? requestError.message : "No se pudo enviar el curso.");
    } finally {
      setSubmittingCourseId(null);
    }
  };

  const availableRoles = (user?.roles ?? []).filter((role): role is PanelRole => role === "admin" || role === "instructor" || role === "alumno");
  const activeCourses = enrollments.filter((item) => !item.progress.isCompleted).length;
  const completedCourses = enrollments.filter((item) => item.progress.isCompleted).length;
  const averageProgress = enrollments.length ? Math.round(enrollments.reduce((acc, item) => acc + item.progress.progressPercent, 0) / enrollments.length) : 0;
  const instructorSummary = useMemo(() => ({
    drafts: manageCourses.filter((item) => item.workflowStatus === "draft").length,
    inReview: manageCourses.filter((item) => item.workflowStatus === "ready_for_review").length,
    published: manageCourses.filter((item) => item.workflowStatus === "published").length,
  }), [manageCourses]);

  if (status === "loading") return <p className="text-sm font-semibold text-[var(--ink-soft)]">Cargando panel...</p>;
  if (status === "guest") return <div className="lm-card p-6"><h1 className="font-[var(--font-sora)] text-2xl">Tu panel está listo</h1><p className="mt-2 text-sm text-[var(--ink-soft)]">Inicia sesión para ver avances y métricas.</p><div className="mt-4 flex gap-3"><Link href="/login" className="lm-btn lm-btn-primary px-4 py-2 text-sm">Iniciar sesión</Link><Link href="/registro" className="lm-btn lm-btn-secondary px-4 py-2 text-sm">Crear cuenta</Link></div></div>;
  if (status === "error") return <div className="lm-card p-6"><h1 className="font-[var(--font-sora)] text-2xl">Panel no disponible</h1><p className="mt-2 text-sm text-[var(--ink-soft)]">{error ?? "No se pudo cargar tu sesión."}</p></div>;

  return (
    <div className="space-y-5">
      <section className="lm-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand)]">Centro de control</p>
            <h1 className="mt-2 font-[var(--font-sora)] text-3xl">{user?.fullName}</h1>
            <p className="mt-1 text-sm text-[var(--ink-soft)]">{user?.email}</p>
          </div>
          <button type="button" onClick={() => { clearSession(); window.location.href = "/login"; }} className="lm-btn lm-btn-secondary px-4 py-2 text-sm">Cerrar sesión</button>
        </div>
        <div className="lm-role-switch">
          {availableRoles.map((role) => (
            <button key={role} type="button" onClick={() => setActiveRole(role)} className={`lm-role-tab ${activeRole === role ? "is-active" : ""}`}>Vista {role}</button>
          ))}
        </div>
      </section>

      {activeRole === "alumno" ? (
        <>
          {studentState === "loading" ? <article className="lm-card p-5"><p className="text-sm text-[var(--ink-soft)]">Cargando experiencia de alumno...</p></article> : null}
          {studentState === "error" ? <article className="lm-card p-5"><p className="text-sm text-[color:var(--danger)]">{studentError}</p></article> : null}
          {studentState === "ready" ? (
            <>
              <section className="grid gap-4 md:grid-cols-3">
                <article className="lm-card p-5"><p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">Cursos activos</p><p className="mt-2 font-[var(--font-sora)] text-3xl">{activeCourses}</p></article>
                <article className="lm-card p-5"><p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">Avance promedio</p><p className="mt-2 font-[var(--font-sora)] text-3xl">{averageProgress}%</p></article>
                <article className="lm-card p-5"><p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">Certificados</p><p className="mt-2 font-[var(--font-sora)] text-3xl">{completedCourses}</p></article>
              </section>
              <p className="px-1 text-xs font-semibold text-[var(--ink-soft)]">Órdenes registradas: {orders.length}</p>
              <section className="lm-card p-6">
                <div className="flex items-center justify-between gap-3"><h2 className="font-[var(--font-sora)] text-2xl">Mis cursos inscritos</h2><Link href="/catalogo" className="text-sm font-semibold text-[var(--brand)] hover:underline">Ir al catálogo</Link></div>
                {enrollments.length === 0 ? <div className="mt-4 rounded-xl border border-dashed border-[var(--line)] bg-[var(--surface-soft)] p-4"><p className="text-sm text-[var(--ink-soft)]">Aún no tienes cursos inscritos.</p></div> : <div className="mt-4 space-y-3">{enrollments.map((item) => <article key={item.enrollmentId} className="rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-base font-semibold">{item.course.title}</h3><p className="mt-1 text-xs text-[var(--ink-soft)]">Instructor: {item.course.instructorName}</p></div><p className="text-lg font-bold text-[var(--brand)]">{item.progress.progressPercent}%</p></div><div className="mt-3 flex flex-wrap justify-end gap-2"><Link href={`/curso/${item.course.slug}`} className="lm-btn lm-btn-secondary px-3 py-1.5 text-xs">Continuar</Link>{item.progress.isCompleted ? <button type="button" disabled={downloadingCertificateId === item.courseId} onClick={() => void onDownloadCertificate(item.courseId)} className="lm-btn lm-btn-primary px-3 py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-70">{downloadingCertificateId === item.courseId ? "Descargando..." : "Certificado"}</button> : null}</div></article>)}</div>}
                {certificateMessage ? <p className="mt-4 text-xs font-semibold text-[var(--brand)]">{certificateMessage}</p> : null}
              </section>
            </>
          ) : null}
        </>
      ) : null}

      {activeRole === "instructor" ? (
        <>
          {instructorState === "loading" ? <article className="lm-card p-5"><p className="text-sm text-[var(--ink-soft)]">Cargando panel instructor...</p></article> : null}
          {instructorState === "error" ? <article className="lm-card p-5"><p className="text-sm text-[color:var(--danger)]">{instructorError}</p></article> : null}
          {instructorState === "ready" ? (
            <>
              <section className="grid gap-4 md:grid-cols-3">
                <article className="lm-card p-5"><p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">Publicados</p><p className="mt-2 font-[var(--font-sora)] text-3xl">{instructorSummary.published}</p></article>
                <article className="lm-card p-5"><p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">En revisión</p><p className="mt-2 font-[var(--font-sora)] text-3xl">{instructorSummary.inReview}</p></article>
                <article className="lm-card p-5"><p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">Borradores</p><p className="mt-2 font-[var(--font-sora)] text-3xl">{instructorSummary.drafts}</p></article>
              </section>
              <section className="lm-card p-6">
                <div className="flex items-center justify-between gap-3"><h2 className="font-[var(--font-sora)] text-2xl">Mis cursos</h2><Link href="/catalogo" className="text-sm font-semibold text-[var(--brand)] hover:underline">Catálogo público</Link></div>
                {instructorMessage ? <p className="mt-3 text-xs font-semibold text-[var(--brand)]">{instructorMessage}</p> : null}
                <div className="mt-4 space-y-3">{manageCourses.map((course) => <article key={course.id} className="rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><div className="flex flex-wrap items-center gap-2"><h3 className="text-base font-semibold">{course.title}</h3><span className={workflowClass(course.workflowStatus)}>{workflowLabel(course.workflowStatus)}</span></div><p className="mt-1 text-xs text-[var(--ink-soft)]">{course.category} · Nivel {course.level}</p></div><p className="text-sm font-semibold">{formatMoney(course.priceCents)}</p></div><div className="mt-3 flex flex-wrap justify-end gap-2"><Link href={`/curso/${course.slug}`} className="lm-btn lm-btn-secondary px-3 py-1.5 text-xs">Ver curso</Link>{course.workflowStatus === "draft" ? <button type="button" disabled={submittingCourseId === course.id} onClick={() => void onSubmitReview(course.id)} className="lm-btn lm-btn-primary px-3 py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-70">{submittingCourseId === course.id ? "Enviando..." : "Enviar a revisión"}</button> : null}</div></article>)}</div>
              </section>
            </>
          ) : null}
        </>
      ) : null}

      {activeRole === "admin" ? (
        <>
          {adminState === "loading" ? <article className="lm-card p-5"><p className="text-sm text-[var(--ink-soft)]">Cargando panel admin...</p></article> : null}
          {adminState === "error" ? <article className="lm-card p-5"><p className="text-sm text-[color:var(--danger)]">{adminError}</p></article> : null}
          {adminState === "ready" ? (
            <>
              <section className="grid gap-4 md:grid-cols-4">
                <article className="lm-card p-5"><p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">Usuarios activos</p><p className="mt-2 font-[var(--font-sora)] text-3xl">{adminUsersActive}</p><p className="mt-1 text-xs text-[var(--ink-soft)]">de {adminUsersTotal}</p></article>
                <article className="lm-card p-5"><p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">Categorías activas</p><p className="mt-2 font-[var(--font-sora)] text-3xl">{adminCategoriesActive}</p></article>
                <article className="lm-card p-5"><p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">Pendientes revisión</p><p className="mt-2 font-[var(--font-sora)] text-3xl">{adminPendingModeration.length}</p></article>
                <article className="lm-card p-5"><p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">Ingreso bruto</p><p className="mt-2 font-[var(--font-sora)] text-3xl">{formatMoney(adminRevenue)}</p><p className="mt-1 text-xs text-[var(--ink-soft)]">Avance promedio: {adminAvgProgress}%</p></article>
              </section>
              <section className="lm-card p-6">
                <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-[var(--font-sora)] text-2xl">Módulos admin</h2><div className="flex flex-wrap gap-2"><Link href="/admin/usuarios" className="lm-btn lm-btn-secondary px-3 py-1.5 text-xs">Usuarios</Link><Link href="/admin/categorias" className="lm-btn lm-btn-secondary px-3 py-1.5 text-xs">Categorías</Link><Link href="/admin/moderacion-cursos" className="lm-btn lm-btn-secondary px-3 py-1.5 text-xs">Moderación</Link><Link href="/admin/reportes-ventas" className="lm-btn lm-btn-secondary px-3 py-1.5 text-xs">Ventas</Link><Link href="/admin/reportes-avance" className="lm-btn lm-btn-secondary px-3 py-1.5 text-xs">Avance</Link></div></div>
                <div className="mt-4 space-y-3">{adminPendingModeration.slice(0, 5).map((course) => <article key={course.id} className="rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] p-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-base font-semibold">{course.title}</h3><p className="mt-1 text-xs text-[var(--ink-soft)]">Instructor: {course.instructorName}</p></div><span className={workflowClass(course.workflowStatus)}>{workflowLabel(course.workflowStatus)}</span></div></article>)}</div>
              </section>
            </>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
