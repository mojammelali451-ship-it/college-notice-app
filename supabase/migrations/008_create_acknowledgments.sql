-- 008_create_acknowledgments.sql
CREATE TABLE acknowledgments (
  notice_id       UUID NOT NULL REFERENCES notices(id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  acknowledged_at TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (notice_id, user_id)
);

CREATE INDEX idx_ack_notice ON acknowledgments(notice_id);
