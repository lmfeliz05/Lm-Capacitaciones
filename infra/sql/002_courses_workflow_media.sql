BEGIN;

ALTER TABLE app.courses
  ADD COLUMN IF NOT EXISTS subtitle TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS cover_image_url TEXT,
  ADD COLUMN IF NOT EXISTS promo_video_url TEXT,
  ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'general',
  ADD COLUMN IF NOT EXISTS workflow_status TEXT NOT NULL DEFAULT 'draft';

UPDATE app.courses
SET workflow_status = CASE
  WHEN is_published = TRUE THEN 'published'
  ELSE 'draft'
END
WHERE workflow_status IS NULL
  OR workflow_status NOT IN ('draft', 'ready_for_review', 'published', 'archived');

UPDATE app.courses
SET category = 'general'
WHERE category IS NULL OR btrim(category) = '';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'courses_workflow_status_check'
  ) THEN
    ALTER TABLE app.courses
      ADD CONSTRAINT courses_workflow_status_check
      CHECK (workflow_status IN ('draft', 'ready_for_review', 'published', 'archived'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_courses_workflow_status
  ON app.courses (workflow_status);

CREATE INDEX IF NOT EXISTS idx_courses_category
  ON app.courses (category);

COMMIT;
