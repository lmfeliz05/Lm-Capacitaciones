# Ruta Completa + Checklist (LM Capacitaciones)

## Progreso global
- Avance total estimado: **44%**
- Tareas completadas: **32**
- Tareas pendientes: **40**
- Total de tareas controladas: **72**

## Fase 0 - Fundacion tecnica (cerrada)
- Progreso de fase: **100%** (15/15)
- [x] Carpeta de proyecto creada en ruta oficial.
- [x] Estructura base (`apps`, `infra`, `docs`, `ops`) creada.
- [x] Repositorio Git inicializado.
- [x] Backend NestJS inicializado en `apps/api`.
- [x] Frontend Next.js inicializado en `apps/web`.
- [x] `docker-compose` preparado para PostgreSQL.
- [x] Nombre de BD configurado: `lm_capacitaciones`.
- [x] Script SQL bootstrap disponible (`000_bootstrap.sql`).
- [x] Migracion inicial MVP creada (`001_schema_mvp.sql`).
- [x] Autenticacion base implementada (`register`, `login`, `me`).
- [x] Roles implementados (`admin`, `instructor`, `alumno`).
- [x] Docker Desktop instalado en la maquina local.
- [x] Variables `.env` base creadas para local/dev.
- [x] Contenedor PostgreSQL levantado y validado localmente.
- [x] Primer commit base del proyecto.

## Fase 0.5 - Maquetacion inicial (primer preview)
- Progreso de fase: **92%** (11/12)
- [x] Sistema visual base definido (color, tipografia, componentes).
- [x] Navegacion principal global (header/footer).
- [x] Home profesional de producto.
- [x] Pagina de login conectada a backend.
- [x] Pagina de registro conectada a backend.
- [x] Pagina de recuperacion (vista inicial).
- [x] Pagina de catalogo inicial.
- [x] Pagina de detalle de curso por `slug`.
- [x] Dashboard inicial con sesion y `auth/me`.
- [x] Pantalla de configuracion inicial.
- [x] Responsive base en desktop y mobile.
- [ ] Ajustes visuales finales segun feedback de negocio.

## Fase 1 - Nucleo academico (MVP)
- Progreso de fase: **50%** (6/12)
- [x] CRUD de cursos.
- [x] CRUD de modulos/secciones.
- [x] CRUD de capitulos/lecciones.
- [ ] Publicacion y despublicacion de cursos.
- [ ] Carga de portada e informacion comercial del curso.
- [ ] Guardado de borradores.
- [ ] Control de orden por posicion en modulos y capitulos.
- [x] API para catalogo de cursos publicados.
- [x] Vista de detalle de curso (publica con datos reales).
- [x] Registro de instructor propietario del curso.
- [ ] Validaciones de negocio para estados del curso.
- [ ] Pruebas unitarias basicas del modulo cursos.

## Fase 2 - Video y recursos
- Progreso de fase: **0%** (0/9)
- [ ] Carga de video por capitulo.
- [ ] Integracion con proveedor de almacenamiento de video.
- [ ] Estado de procesamiento de video (processing/ready/failed).
- [ ] Reproductor estable en frontend.
- [ ] Subida de materiales (PDF, DOCX, PPT, ZIP).
- [ ] Descarga segura de materiales por usuario inscrito.
- [ ] Preview de lecciones gratuitas.
- [ ] Registro de duracion real del video.
- [ ] Pruebas end-to-end del flujo de reproduccion.

## Fase 3 - Experiencia del alumno
- Progreso de fase: **0%** (0/6)
- [ ] Inscripcion a cursos.
- [ ] Marcado de leccion completada.
- [ ] Barra de progreso por curso.
- [ ] Reanudar video desde ultimo segundo.
- [ ] Dashboard del alumno (cursos activos/finalizados).
- [ ] Certificado basico de finalizacion.

## Fase 4 - Administracion y monetizacion
- Progreso de fase: **0%** (0/8)
- [ ] Panel admin de usuarios.
- [ ] Panel admin de categorias.
- [ ] Moderacion de cursos.
- [ ] Integracion de pagos.
- [ ] Historial de ordenes/pagos.
- [ ] Reglas de acceso post-compra.
- [ ] Reporte de ventas por curso.
- [ ] Reporte de avance de alumnos.

## Fase 5 - Calidad, seguridad y lanzamiento
- Progreso de fase: **0%** (0/10)
- [ ] Hardening de seguridad (rate limit, headers, politicas).
- [ ] Politica de contrasenas y recuperacion robusta.
- [ ] Logs estructurados y trazabilidad.
- [ ] Monitoreo de errores y performance.
- [ ] Pipeline CI/CD (build + test + deploy).
- [ ] Estrategia de backups.
- [ ] QA funcional completa MVP.
- [ ] Prueba de carga basica.
- [ ] Documentacion operativa de despliegue.
- [ ] Lanzamiento beta controlado.
