-- 004_create_notices.sql
CREATE TABLE notices (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title           TEXT NOT NULL,
  body            TEXT NOT NULL,
  category_id     UUID REFERENCES categories(id) ON DELETE RESTRICT,
  created_by      UUID REFERENCES profiles(id) ON DELETE SET NULL,
  department_id   UUID REFERENCES departments(id) ON DELETE SET NULL,
  status          TEXT NOT NULL DEFAULT 'draft'
                    CHECK (status IN ('draft', 'published', 'scheduled', 'archived')),
  is_pinned       BOOLEAN DEFAULT false,
  requires_ack    BOOLEAN DEFAULT false,
  publish_at      TIMESTAMPTZ,
  expires_at      TIMESTAMPTZ,
  published_at    TIMESTAMPTZ,
  created_at      TIMESTAMPTZ DEFAULT now(),
  updated_at      TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_notices_status ON notices(status);
CREATE INDEX idx_notices_department ON notices(department_id);
CREATE INDEX idx_notices_publish_at ON notices(publish_at);
CREATE INDEX idx_notices_published_at ON notices(published_at DESC);

-- Full-text search
CREATE INDEX idx_notices_fts ON notices
  USING GIN (to_tsvector('english', title || ' ' || body));
