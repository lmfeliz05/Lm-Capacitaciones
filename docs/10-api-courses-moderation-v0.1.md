# API Moderacion de Cursos v0.1

## Objetivo
Habilitar flujo editorial para revision y aprobacion de cursos por administradores.

## Flujo base
1. Instructor prepara curso en borrador.
2. Instructor envia curso a revision.
3. Admin revisa y decide:
   - aprobar y publicar
   - solicitar cambios
   - archivar

## Endpoints
- `POST /api/v1/courses/:courseId/submit-review` (`admin`, `instructor`)
  - Envía curso a `ready_for_review`.
- `GET /api/v1/courses/admin/moderation` (`admin`)
  - Lista cursos por estado de moderacion (default `ready_for_review`).
  - Filtros: `status`, `search`.
- `POST /api/v1/courses/admin/:courseId/moderate` (`admin`)
  - Body:
    - `action`: `approve` | `request_changes` | `archive`
    - `feedback?`: texto opcional (obligatorio en `request_changes`)

## Reglas
- `approve` solo aplica en cursos `ready_for_review`.
- `request_changes` devuelve curso a `draft`.
- `archive` mueve curso a `archived`.
- Moderacion registra:
  - `review_feedback`
  - `reviewed_by`
  - `reviewed_at`

## Base de datos
- Migracion: `infra/sql/005_course_moderation.sql`

## Frontend
- Ruta: `/admin/moderacion-cursos`
- Permite:
  - buscar por titulo/slug/instructor
  - filtrar por estado
  - aprobar, solicitar cambios o archivar con feedback
