BEGIN;

CREATE TABLE IF NOT EXISTS app.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_categories_slug ON app.categories(slug);
CREATE INDEX IF NOT EXISTS idx_categories_is_active ON app.categories(is_active);

INSERT INTO app.categories (name, slug, description)
VALUES
  ('General', 'general', 'Categoria base para cursos iniciales'),
  ('Data y BI', 'data-bi', 'Cursos de analitica, reportes y visualizacion'),
  ('Cloud y DevOps', 'cloud-devops', 'Capacitaciones de nube y automatizacion'),
  ('Gestion de proyectos', 'gestion-proyectos', 'Cursos de liderazgo y gestion')
ON CONFLICT (slug) DO NOTHING;

COMMIT;
