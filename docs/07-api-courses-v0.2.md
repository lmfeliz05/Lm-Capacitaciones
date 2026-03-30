# API Cursos v0.4 (Fase 1 + Fase 2 cerradas, Fase 3 en progreso)

## Endpoints publicos
- `GET /api/v1/courses/public`
  - Lista de cursos publicados para catalogo.
- `GET /api/v1/courses/public/:slug`
  - Detalle publico de curso con modulos y capitulos.
  - Lecciones no `preview` se devuelven bloqueadas (sin `video` ni `resources`).

## Endpoints de gestion (requieren JWT + rol `admin` o `instructor`)
- `GET /api/v1/courses/manage`
- `GET /api/v1/courses/manage/:courseId`
- `POST /api/v1/courses`
- `PATCH /api/v1/courses/:courseId`
- `POST /api/v1/courses/:courseId/draft`
- `POST /api/v1/courses/:courseId/publish`
- `POST /api/v1/courses/:courseId/unpublish`
- `DELETE /api/v1/courses/:courseId`

### Modulos (secciones)
- `POST /api/v1/courses/:courseId/sections`
- `PATCH /api/v1/courses/:courseId/sections/:sectionId`
- `PATCH /api/v1/courses/:courseId/sections/reorder`
- `DELETE /api/v1/courses/:courseId/sections/:sectionId`

### Capitulos (lecciones)
- `POST /api/v1/courses/:courseId/sections/:sectionId/lessons`
- `PATCH /api/v1/courses/:courseId/sections/:sectionId/lessons/:lessonId`
- `PATCH /api/v1/courses/:courseId/sections/:sectionId/lessons/reorder`
- `DELETE /api/v1/courses/:courseId/sections/:sectionId/lessons/:lessonId`

### Video por capitulo
- `POST /api/v1/courses/:courseId/sections/:sectionId/lessons/:lessonId/video`
  - Crea o reemplaza metadata del video de una leccion.
- `PATCH /api/v1/courses/:courseId/sections/:sectionId/lessons/:lessonId/video`
  - Actualiza estado/proveedor/url/archivo fuente.
- `DELETE /api/v1/courses/:courseId/sections/:sectionId/lessons/:lessonId/video`
- `POST /api/v1/courses/:courseId/sections/:sectionId/lessons/:lessonId/video/upload`
  - Carga archivo real (`multipart/form-data`, campo `file`) y registra proveedor `local`.
  - Intenta calcular duracion real del video y la sincroniza en la leccion.

### Materiales de apoyo por capitulo
- `POST /api/v1/courses/:courseId/sections/:sectionId/lessons/:lessonId/resources`
- `PATCH /api/v1/courses/:courseId/sections/:sectionId/lessons/:lessonId/resources/:resourceId`
- `DELETE /api/v1/courses/:courseId/sections/:sectionId/lessons/:lessonId/resources/:resourceId`
- `POST /api/v1/courses/:courseId/sections/:sectionId/lessons/:lessonId/resources/upload`
  - Carga archivo real (`multipart/form-data`, campo `file`) y crea recurso.
- `GET /api/v1/courses/:courseId/sections/:sectionId/lessons/:lessonId/resources/:resourceId/download`
  - Descarga segura (JWT).
  - `admin` o instructor propietario: permitido.
  - `alumno`: permitido si esta inscrito o si la leccion es `preview`.

### Moderacion editorial de cursos
- `POST /api/v1/courses/:courseId/submit-review`
  - Envia curso a `ready_for_review` (admin/instructor).
- `GET /api/v1/courses/admin/moderation`
  - Lista cursos de moderacion (admin), filtro por `status` y `search`.
- `POST /api/v1/courses/admin/:courseId/moderate`
  - Acciones de admin:
    - `approve`
    - `request_changes` (requiere feedback)
    - `archive`

## Endpoints de alumno/progreso (JWT + rol `admin|instructor|alumno`)
- `GET /api/v1/courses/me/enrollments`
  - Lista de cursos inscritos del usuario con progreso agregado (total/completadas/%).
- `GET /api/v1/courses/me/enrollments/:courseId/progress`
  - Progreso detallado del curso por leccion (incluye ultima posicion y completado).
- `GET /api/v1/courses/me/enrollments/:courseId/certificate`
  - Descarga de certificado basico (PDF) para cursos completados al 100%.
- `GET /api/v1/courses/:courseId/access`
  - Detalle del curso segun permisos:
    - inscrito / admin / instructor propietario: acceso completo.
    - no inscrito: solo contenido `preview`.
- `POST /api/v1/courses/:courseId/enroll`
  - Inscribe al usuario autenticado al curso.
- `POST /api/v1/courses/:courseId/sections/:sectionId/lessons/:lessonId/progress`
  - Actualiza progreso de leccion (`lastPositionSeconds` y/o `completed`).

## Reglas actuales
- Instructor solo puede gestionar sus propios cursos.
- Admin puede gestionar cualquier curso y reasignar instructor.
- Slug se autogenera y evita colisiones.
- El curso nace en estado `draft`.
- Publicar exige validaciones de negocio (estructura minima + portada + descripcion).
- `position` de modulo/capitulo se autocalcula y permite reordenamiento seguro.
- Actualizar campos principales de un curso publicado requiere volverlo a borrador.
- Progreso de lecciones requiere inscripcion del alumno (excepto `admin` o instructor propietario).
- Al marcar `completed=true`, se registra `completed_at` y el curso recalcula progreso agregado.
- El dashboard consume datos reales de inscripciones y avance.
- Moderacion registra `reviewFeedback`, `reviewedBy`, `reviewedByName` y `reviewedAt`.
- Inscripcion directa (`/courses/:courseId/enroll`) solo aplica para cursos gratuitos o roles admin/instructor propietario.

## Campos comerciales de curso
- `subtitle`
- `coverImageUrl`
- `promoVideoUrl`
- `category`
- `workflowStatus` (`draft`, `ready_for_review`, `published`, `archived`)

## Migracion asociada
- Script: `infra/sql/002_courses_workflow_media.sql`
- Objetivo: extender tabla `app.courses` para flujo editorial + metadata comercial.

## Integracion frontend
- Home y Catalogo consultan `/courses/public`.
- Detalle de curso consulta `/courses/public/:slug`.
- Detalle de curso recibe `video` y `resources` por leccion.
- En vista publica, lecciones no `preview` no exponen `video` ni `resources`.
- Si API no esta disponible, frontend cae a datos mock para no romper preview.

## Estado de Fase 2 (cerrada)
- Registro de video por capitulo: habilitado (metadata).
- Carga de archivo real de video: habilitada en proveedor local (`uploads/videos`) y exposicion publica en `/media/videos`.
- Estado de procesamiento de video (`processing`, `ready`, `failed`): habilitado.
- Registro de materiales de apoyo por capitulo: habilitado.
- Carga de archivo real de recursos: habilitada en proveedor local (`uploads/resources`).
- Descarga segura de recursos: habilitada por endpoint protegido.
- Registro de duracion real: habilitado y sincronizado en `lessons.duration_seconds`.

## Estado de Fase 3 (avance actual)
- Inscripcion: habilitada.
- Progreso por leccion: habilitado.
- Reanudar video por ultimo segundo: habilitado.
- Dashboard de alumno con datos reales: habilitado.
- Certificado basico: habilitado.

## Migraciones nuevas
- `infra/sql/002_courses_workflow_media.sql`
- `infra/sql/003_lesson_video_duration.sql`
- `infra/sql/005_course_moderation.sql`

## Pruebas E2E
- `test/courses-media.e2e-spec.ts`
  - Verifica payload publico de curso con lecciones preview/no-preview.
  - Verifica descarga de recurso como adjunto en endpoint de media.

## Variables de entorno relacionadas
- `PUBLIC_API_URL` en `apps/api/.env` para construir URL publica de archivos subidos.
