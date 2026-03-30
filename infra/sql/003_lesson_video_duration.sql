BEGIN;

ALTER TABLE app.lesson_videos
  ADD COLUMN IF NOT EXISTS duration_seconds INTEGER NOT NULL DEFAULT 0;

UPDATE app.lesson_videos
SET duration_seconds = 0
WHERE duration_seconds IS NULL OR duration_seconds < 0;

COMMIT;
