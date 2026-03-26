# Base de datos PostgreSQL

## Nombre de la base de datos
`lm_capacitaciones`

## Convenciones
- Esquema principal: `app`
- Claves primarias: UUID
- Campos de auditoria: `created_at`, `updated_at`

## Entidades base del MVP
- `users`
- `roles`
- `user_roles`
- `courses`
- `course_sections`
- `lessons`
- `lesson_videos`
- `lesson_resources`
- `enrollments`
- `lesson_progress`

## Proxima accion tecnica
Crear migracion inicial en `infra/sql/001_schema_mvp.sql` con estas tablas y relaciones.
