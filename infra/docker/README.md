# Docker local - LM Capacitaciones

## Requisito
Instalar Docker Desktop en Windows.

## Levantar PostgreSQL
Desde la raiz del proyecto:

```bash
npm run db:up
```

## Ver logs

```bash
npm run db:logs
```

## Detener contenedor

```bash
npm run db:down
```

## Notas
- El contenedor crea la base `lm_capacitaciones`.
- Los scripts `infra/sql/000_bootstrap.sql` y `infra/sql/001_schema_mvp.sql` se ejecutan automaticamente en un volumen nuevo.
