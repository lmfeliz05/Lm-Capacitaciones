# API Reportes v0.1

## Objetivo
Entregar vistas administrativas para control comercial y academico:
- ventas por curso
- avance de alumnos por curso

## Endpoints (JWT + Admin)
- `GET /api/v1/reports/admin/sales-by-course`
  - Reporta ventas pagadas agrupadas por curso.
  - Filtros opcionales:
    - `courseId` (UUID)
    - `from` (ISO date-time)
    - `to` (ISO date-time)
- `GET /api/v1/reports/admin/student-progress`
  - Reporta avance por inscripcion alumno-curso.
  - Filtros opcionales:
    - `courseId` (UUID)
    - `search` (nombre, correo o curso)

## Resumen de salida
- Ventas:
  - `summary.courses`
  - `summary.ordersPaid`
  - `summary.studentsPaid`
  - `summary.grossRevenueCents`
- Avance:
  - `summary.enrollments`
  - `summary.completedEnrollments`
  - `summary.averageProgressPercent`

## Fuentes de datos
- `app.orders` (solo `status = paid`)
- `app.enrollments`
- `app.lesson_progress`
- `app.lessons`
- `app.course_sections`

## Frontend conectado
- `/admin/reportes-ventas`
- `/admin/reportes-avance`

## Pruebas
- E2E: `apps/api/test/reports.e2e-spec.ts`
