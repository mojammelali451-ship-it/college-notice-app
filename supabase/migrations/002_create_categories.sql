-- 002_create_categories.sql
CREATE TABLE categories (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL UNIQUE,
  color       TEXT NOT NULL,
  bg_color    TEXT NOT NULL,
  created_at  TIMESTAMPTZ DEFAULT now()
);
