-- Bootstrap inicial para LM Capacitaciones
-- Ejecutar con un usuario con permisos suficientes.

-- 1) Crear base de datos
-- CREATE DATABASE lm_capacitaciones;

-- 2) Conectarse a la base lm_capacitaciones y ejecutar:
CREATE SCHEMA IF NOT EXISTS app;
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 3) Validacion rapida
-- SELECT current_database();
-- SELECT schema_name FROM information_schema.schemata WHERE schema_name = 'app';
