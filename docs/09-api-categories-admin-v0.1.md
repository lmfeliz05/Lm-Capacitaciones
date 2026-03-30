# API Categorias Admin v0.1

## Alcance
Modulo para administrar categorias de cursos.

## Endpoints publicos
- `GET /api/v1/categories/public`
  - Devuelve categorias activas para catalogo.

## Endpoints admin (JWT + rol `admin`)
- `GET /api/v1/categories/admin`
  - Filtros opcionales:
    - `search` (nombre o slug)
    - `isActive` (`true` o `false`)
- `POST /api/v1/categories/admin`
  - Crea categoria: `name`, `slug?`, `description?`
- `PATCH /api/v1/categories/admin/:categoryId`
  - Edita nombre, slug y descripcion.
- `PATCH /api/v1/categories/admin/:categoryId/status`
  - Activa o desactiva categoria.

## Base de datos
- Migracion: `infra/sql/004_categories.sql`
- Tabla: `app.categories`
  - `name` unico
  - `slug` unico
  - `is_active` para control de disponibilidad

## Frontend conectado
- Ruta admin: `/admin/categorias`
- Funcionalidades:
  - Busqueda y filtro por estado
  - Creacion de categoria
  - Edicion de categoria
  - Activar/desactivar categoria
