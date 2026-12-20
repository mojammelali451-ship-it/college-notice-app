// supabase/functions/auto-publish-scheduled/index.ts
//
// Runs every minute (pg_cron schedule in 015_cron_jobs.sql).
// 1. Find notices where status = 'scheduled' AND publish_at <= now().
// 2. Mark them published.
// 3. Trigger send-notice-email for each newly published notice.

import { createClient } from 'jsr:@supabase/supabase-js@2'

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
)

Deno.serve(async () => {
  try {
    const { data: due, error } = await supabase
      .from('notices')
      .select('id')
      .eq('status', 'scheduled')
      .lte('publish_at', new Date().toISOString())
    if (error) throw error

    let count = 0
    for (const n of due ?? []) {
      const { error: uErr } = await supabase
        .from('notices')
        .update({ status: 'published', published_at: new Date().toISOString() })
        .eq('id', n.id)
      if (uErr) continue
      count++
      // Fire and forget email dispatch.
      await supabase.functions.invoke('send-notice-email', { body: { notice_id: n.id } })
    }
    return new Response(JSON.stringify({ ok: true, published: count }), {
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 500 })
  }
})
