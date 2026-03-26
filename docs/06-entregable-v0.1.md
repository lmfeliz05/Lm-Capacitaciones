# Entregable v0.1 - Preview inicial

## Objetivo
Entregar una primera version navegable y visual de LM Capacitaciones para validar estructura, estilo y direccion del producto.

## Alcance completado
- Frontend con home y sistema visual inicial.
- Flujo visual de autenticacion (`login`, `registro`, `recuperar`).
- Catalogo y detalle de curso con estructura por modulos/capitulos.
- Dashboard y configuracion inicial.
- Integracion frontend con API de auth (`login`, `register`, `me`).
- Backend con autenticacion por roles y migracion base.

## Validaciones ejecutadas
- `apps/web`: `npm run lint` OK, `npm run build` OK.
- `apps/api`: `npm run lint` OK, `npm run build` OK.
- `apps/api`: `npm run test` OK, `npm run test:e2e` OK.

## Bloqueos actuales
- No hay bloqueos tecnicos criticos para continuar al siguiente ciclo.
- Queda pendiente solo el primer commit base del repositorio.

## Decision para el siguiente paso
Iniciar Fase 1 (nucleo academico) con CRUD de cursos/modulos/capitulos.
