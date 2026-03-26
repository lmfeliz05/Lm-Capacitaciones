# API Cursos v0.2 (Fase 1 iniciada)

## Endpoints publicos
- `GET /api/v1/courses/public`
  - Lista de cursos publicados para catalogo.
- `GET /api/v1/courses/public/:slug`
  - Detalle publico de curso con modulos y capitulos.

## Endpoints de gestion (requieren JWT + rol `admin` o `instructor`)
- `GET /api/v1/courses/manage`
- `GET /api/v1/courses/manage/:courseId`
- `POST /api/v1/courses`
- `PATCH /api/v1/courses/:courseId`
- `DELETE /api/v1/courses/:courseId`

### Modulos (secciones)
- `POST /api/v1/courses/:courseId/sections`
- `PATCH /api/v1/courses/:courseId/sections/:sectionId`
- `DELETE /api/v1/courses/:courseId/sections/:sectionId`

### Capitulos (lecciones)
- `POST /api/v1/courses/:courseId/sections/:sectionId/lessons`
- `PATCH /api/v1/courses/:courseId/sections/:sectionId/lessons/:lessonId`
- `DELETE /api/v1/courses/:courseId/sections/:sectionId/lessons/:lessonId`

## Reglas actuales
- Instructor solo puede gestionar sus propios cursos.
- Admin puede gestionar cualquier curso y reasignar instructor.
- Slug se autogenera y evita colisiones.
- `position` de modulo/capitulo se autocalcula si no se envia.

## Integracion frontend
- Home y Catalogo consultan `/courses/public`.
- Detalle de curso consulta `/courses/public/:slug`.
- Si API no esta disponible, frontend cae a datos mock para no romper preview.
