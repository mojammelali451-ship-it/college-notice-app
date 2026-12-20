-- 015_cron_jobs.sql
-- Enables pg_cron + pg_net so Edge Functions can be invoked on a schedule.
-- Replace <PROJECT_REF> and <SERVICE_ROLE_KEY> placeholders, then run this
-- migration manually in SQL editor.

CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- auto-publish-scheduled: every minute
SELECT cron.schedule(
  'auto-publish-scheduled',
  '* * * * *',
  $$
  SELECT net.http_post(
    url := 'https://<PROJECT_REF>.functions.supabase.co/auto-publish-scheduled',
    headers := jsonb_build_object('Authorization', 'Bearer <SERVICE_ROLE_KEY>')
  );
  $$
);

-- send-acknowledgment-reminder: hourly
SELECT cron.schedule(
  'send-acknowledgment-reminder',
  '0 * * * *',
  $$
  SELECT net.http_post(
    url := 'https://<PROJECT_REF>.functions.supabase.co/send-acknowledgment-reminder',
    headers := jsonb_build_object('Authorization', 'Bearer <SERVICE_ROLE_KEY>')
  );
  $$
);
