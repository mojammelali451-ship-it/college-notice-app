-- 006_create_notice_attachments.sql
CREATE TABLE notice_attachments (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  notice_id     UUID NOT NULL REFERENCES notices(id) ON DELETE CASCADE,
  file_name     TEXT NOT NULL,
  storage_path  TEXT NOT NULL,
  mime_type     TEXT NOT NULL,
  file_size     INTEGER NOT NULL,
  created_at    TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_attachments_notice ON notice_attachments(notice_id);
