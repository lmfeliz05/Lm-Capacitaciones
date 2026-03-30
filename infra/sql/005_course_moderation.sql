BEGIN;

ALTER TABLE app.courses
  ADD COLUMN IF NOT EXISTS review_feedback TEXT,
  ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES app.users(id),
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_courses_reviewed_by
  ON app.courses (reviewed_by);

CREATE INDEX IF NOT EXISTS idx_courses_reviewed_at
  ON app.courses (reviewed_at);

COMMIT;
