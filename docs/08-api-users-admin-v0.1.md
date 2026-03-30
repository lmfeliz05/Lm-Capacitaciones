# API Usuarios Admin v0.1

## Alcance
Modulo administrativo para gestion de cuentas de plataforma.

## Endpoints (requieren JWT + rol `admin`)
- `GET /api/v1/users/admin`
  - Lista usuarios con filtros opcionales:
    - `search` (nombre o correo)
    - `role` (`admin`, `instructor`, `alumno`)
    - `isActive` (`true`, `false`)
- `PATCH /api/v1/users/admin/:userId/status`
  - Activa o desactiva cuenta:
    - body: `{ "isActive": boolean }`
- `PATCH /api/v1/users/admin/:userId/roles`
  - Reasigna roles del usuario:
    - body: `{ "roles": ["admin" | "instructor" | "alumno", ...] }`

## Reglas de negocio
- Un usuario debe conservar al menos un rol.
- Un admin no puede desactivarse a si mismo.
- Un admin no puede quitarse su propio rol `admin`.

## Frontend conectado
- Ruta: `/admin/usuarios`
- Funcionalidades:
  - Busqueda y filtros
  - Activar/desactivar usuarios
  - Edicion de roles por usuario
