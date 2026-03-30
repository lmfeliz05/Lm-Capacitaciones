# API Pagos v0.1 (Proveedor Demo)

## Objetivo
Habilitar compra de cursos pagos con orden, pago y matricula automatica.

## Endpoints (JWT)
- `POST /api/v1/payments/checkout`
  - Crea checkout para curso pago.
  - Provider actual soportado: `demo`.
  - Si `autoConfirm=true`, marca pago como `paid` y matricula al alumno.
- `POST /api/v1/payments/orders/:orderId/confirm`
  - Confirma orden pendiente como pagada (flujo demo/manual).
- `GET /api/v1/payments/me/orders`
  - Historial de ordenes/pagos del usuario autenticado.
  - Filtro opcional `status`: `pending`, `paid`, `failed`, `cancelled`.

## Reglas de negocio
- No se puede comprar curso propio (instructor).
- Solo cursos publicados y de precio mayor a 0 entran en checkout.
- Si ya existe compra pagada, retorna acceso existente.
- Al pagar, se crea (o asegura) inscripcion en `app.enrollments`.

## Esquema de datos
- Migracion: `infra/sql/006_payments_orders.sql`
- Tablas:
  - `app.orders`
  - `app.payments`

## Frontend conectado
- Ficha de curso (`/curso/[slug]`)
  - Compra demo para cursos pagos.
  - Inscripcion directa para cursos gratis.
- Dashboard (`/dashboard`)
  - Historial de compras/ordenes.
