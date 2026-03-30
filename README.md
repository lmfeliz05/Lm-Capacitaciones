# LM Capacitaciones

Proyecto base para una plataforma de cursos online tipo Udemy.

## Ruta oficial del proyecto
`E:\Proyectos\PaginasWeb\LM Capacitaciones`

## Base de datos
- Motor: PostgreSQL
- Nombre: `lm_capacitaciones`

## Estructura
- `apps/web`: frontend
- `apps/api`: backend
- `packages/shared`: codigo compartido
- `infra/sql`: scripts SQL y migraciones
- `infra/docker`: contenedores locales
- `docs`: levantamiento, backlog y decisiones
- `ops`: checklists operativos

## Stack inicial
- Frontend: Next.js (App Router + Tailwind v4)
- Backend: NestJS
- DB: PostgreSQL
- Infra local: Docker Compose

## Comandos utiles
Desde la raiz:

```bash
npm run dev:web
npm run dev:api
npm run build:web
npm run build:api
npm run test:api
npm run db:up
npm run db:logs
npm run db:down
```

## Primeros pasos
1. Copiar variables:
   - `apps/api/.env.example` a `apps/api/.env`
   - `apps/web/.env.example` a `apps/web/.env.local`
   - `infra/docker/.env.example` a `infra/docker/.env`
2. Levantar PostgreSQL con `npm run db:up`.
3. Ejecutar API y Web por separado.

## Rutas preview v0.1
- `/`: home
- `/login`: acceso
- `/registro`: alta de cuenta
- `/recuperar`: recuperacion inicial
- `/catalogo`: listado de cursos
- `/curso/[slug]`: detalle de curso
- `/dashboard`: panel inicial
- `/configuracion`: ajustes de cuenta

Revisa `docs/01-manera-de-trabajo.md` para el flujo detallado, `docs/04-ruta-completa-checklist.md` para el avance real y `infra/sql/001_schema_mvp.sql` para el esquema inicial.

## Estado actual
- Fase 0 cerrada al 100%.
- Fase 1 cerrada al 100% (flujo de borrador/publicacion + orden + validaciones).
- Fase 2 cerrada al 100% (video, recursos, reproductor, descarga segura, preview y E2E).
- Fase 3 cerrada al 100% (inscripciones, progreso por leccion, reanudar video, dashboard real y certificado basico).
- Fase 4 cerrada al 100%: admin (usuarios/categorias/moderacion) + pagos + historial + acceso post-compra + reportes.
- Referencias de endpoints: `docs/07-api-courses-v0.2.md`, `docs/11-api-payments-v0.1.md`, `docs/12-api-reports-v0.1.md`.
