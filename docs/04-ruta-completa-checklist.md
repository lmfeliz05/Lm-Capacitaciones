# Ruta Completa + Checklist (LM Capacitaciones)

## Progreso global
- Avance total estimado: **86%**
- Tareas completadas: **62**
- Tareas pendientes: **10**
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
- Progreso de fase: **100%** (12/12)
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
- [x] Ajustes visuales finales segun feedback de negocio.

## Fase 1 - Nucleo academico (MVP)
- Progreso de fase: **100%** (12/12)
- [x] CRUD de cursos.
- [x] CRUD de modulos/secciones.
- [x] CRUD de capitulos/lecciones.
- [x] Publicacion y despublicacion de cursos.
- [x] Carga de portada e informacion comercial del curso.
- [x] Guardado de borradores.
- [x] Control de orden por posicion en modulos y capitulos.
- [x] API para catalogo de cursos publicados.
- [x] Vista de detalle de curso (publica con datos reales).
- [x] Registro de instructor propietario del curso.
- [x] Validaciones de negocio para estados del curso.
- [x] Pruebas unitarias basicas del modulo cursos.

## Fase 2 - Video y recursos
- Progreso de fase: **100%** (9/9)
- [x] Carga de video por capitulo.
- [x] Integracion con proveedor de almacenamiento de video.
- [x] Estado de procesamiento de video (processing/ready/failed).
- [x] Reproductor estable en frontend.
- [x] Subida de materiales (PDF, DOCX, PPT, ZIP).
- [x] Descarga segura de materiales por usuario inscrito.
- [x] Preview de lecciones gratuitas.
- [x] Registro de duracion real del video.
- [x] Pruebas end-to-end del flujo de reproduccion.

## Fase 3 - Experiencia del alumno
- Progreso de fase: **100%** (6/6)
- [x] Inscripcion a cursos.
- [x] Marcado de leccion completada.
- [x] Barra de progreso por curso.
- [x] Reanudar video desde ultimo segundo.
- [x] Dashboard del alumno (cursos activos/finalizados).
- [x] Certificado basico de finalizacion.

## Fase 4 - Administracion y monetizacion
- Progreso de fase: **100%** (8/8)
- [x] Panel admin de usuarios.
- [x] Panel admin de categorias.
- [x] Moderacion de cursos.
- [x] Integracion de pagos.
- [x] Historial de ordenes/pagos.
- [x] Reglas de acceso post-compra.
- [x] Reporte de ventas por curso.
- [x] Reporte de avance de alumnos.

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
