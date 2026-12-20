-- 010_create_notifications.sql
CREATE TABLE notifications (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  notice_id   UUID REFERENCES notices(id) ON DELETE SET NULL,
  type        TEXT NOT NULL CHECK (type IN ('new_notice', 'ack_reminder', 'system')),
  title       TEXT NOT NULL,
  body        TEXT,
  is_read     BOOLEAN DEFAULT false,
  created_at  TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_notif_user_unread ON notifications(user_id, is_read, created_at DESC);
