-- 009_create_bookmarks.sql
CREATE TABLE bookmarks (
  notice_id   UUID NOT NULL REFERENCES notices(id) ON DELETE CASCADE,
  user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (notice_id, user_id)
);

CREATE INDEX idx_bookmarks_user ON bookmarks(user_id);
