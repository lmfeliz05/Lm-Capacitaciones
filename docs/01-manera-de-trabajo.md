# Manera de trabajo - LM Capacitaciones

## 1) Metodo de ejecucion
Trabajaremos en ciclos cortos de 1 semana:
- Plan: definir entregables semanales.
- Build: implementar funciones priorizadas.
- Verify: pruebas funcionales y tecnicas.
- Demo: validar resultados y decidir el siguiente ciclo.

## 2) Flujo de ramas (git)
- `main`: estable y desplegable.
- `develop`: integracion del sprint.
- `feature/<modulo>-<descripcion>`: trabajo por tarea.

## 3) Definiciones clave
Definition of Ready (DoR):
- Historia clara.
- Criterios de aceptacion definidos.
- Dependencias conocidas.

Definition of Done (DoD):
- Codigo implementado.
- Pruebas basicas pasando.
- Documentacion minima actualizada.
- Revisado y fusionado.

## 4) Prioridad del MVP
1. Autenticacion y roles.
2. CRUD de cursos/modulos/capitulos.
3. Carga y reproduccion de video por capitulo.
4. Carga de documentos/materiales por leccion.
5. Progreso del alumno.

## 5) Ceremonias minimas
- Lunes: planeacion (30-45 min).
- Diario: seguimiento rapido (10 min).
- Viernes: demo + retrospectiva (30 min).

## 6) Riesgos iniciales a vigilar
- Costo y rendimiento de video hosting/transcoding.
- Permisos por rol mal definidos.
- Alcance del MVP creciendo sin control.
