-- 007_create_notice_reads.sql
CREATE TABLE notice_reads (
  notice_id   UUID NOT NULL REFERENCES notices(id) ON DELETE CASCADE,
  user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  read_at     TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (notice_id, user_id)
);

CREATE INDEX idx_reads_notice ON notice_reads(notice_id);
CREATE INDEX idx_reads_user ON notice_reads(user_id);
