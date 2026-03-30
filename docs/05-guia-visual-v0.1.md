# Guia Visual v0.1 - LM Capacitaciones

## Identidad visual
- Enfoque: profesional, academico, moderno.
- Direccion estetica: superficie clara, jerarquia tipografica fuerte, acentos sobrios.

## Paleta base
- `--background`: `#f3f6fb`
- `--surface`: `#ffffff`
- `--surface-soft`: `#f8fbff`
- `--foreground`: `#172132`
- `--ink-soft`: `#5b6674`
- `--brand`: `#0f5d8f`
- `--brand-soft`: `#d8ebf8`
- `--accent`: `#cf7532`
- `--accent-soft`: `#f8e6d8`
- `--line`: `#d9e2ec`

## Tipografia
- Titulares: `Sora`
- Texto/UI: `Manrope`

## Componentes base
- Header sticky con navegacion principal.
- Footer institucional.
- Cards reutilizables (`lm-card`).
- Inputs y labels estandar (`lm-input`, `lm-label`).
- Botones primario/secundario (`lm-btn-primary`, `lm-btn-secondary`).

## Interacciones UX (v0.2)
- Header con tema oscuro premium y contraste alto.
- Menus desplegables por `hover` (sin click) para:
  - Explorar (mega menu por columnas).
  - Mi aprendizaje.
  - Favoritos / cesta / notificaciones.
  - Perfil de usuario.
- Variante mobile con accesos rapidos equivalentes.

## Paginas maquetadas en preview
- Home: `/`
- Login: `/login`
- Registro: `/registro`
- Recuperar cuenta: `/recuperar`
- Catalogo: `/catalogo`
- Detalle de curso: `/curso/[slug]`
- Dashboard: `/dashboard`
- Configuracion: `/configuracion`

## Criterios de continuidad
- Mantener coherencia de tokens visuales en nuevas pantallas.
- No introducir estilos aislados fuera de variables globales.
- Cualquier ajuste de marca debe actualizar primero esta guia.
- Evitar clonar interfaces de terceros: tomar patrones UX y reinterpretarlos con identidad LM.
