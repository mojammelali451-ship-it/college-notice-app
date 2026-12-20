// supabase/functions/send-acknowledgment-reminder/index.ts
//
// Runs hourly (pg_cron).
// 1. Find notices where requires_ack = true, published > 24h ago.
// 2. For each, find targeted students who haven't acknowledged.
// 3. Skip students already reminded in last 24h.
// 4. Send reminder notifications + push + email.

import { createClient } from 'jsr:@supabase/supabase-js@2'

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
)

interface BodyPayload {
  notice_id?: string // optional: send reminder for a single notice (manual trigger)
}

Deno.serve(async (req) => {
  try {
    const body: BodyPayload = await req.json().catch(() => ({}))
    const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString()

    let q = supabase
      .from('notices')
      .select('id, title, body, published_at, status, requires_ack')
      .eq('requires_ack', true)
      .eq('status', 'published')
    if (body.notice_id) q = q.eq('id', body.notice_id)
    else q = q.lte('published_at', since)

    const { data: notices } = await q
    let reminded = 0

    for (const n of notices ?? []) {
      const { data: targets } = await supabase
        .from('notice_targets')
        .select('*')
        .eq('notice_id', n.id)

      let recipients: { id: string; email: string }[] = []
      for (const t of targets ?? []) {
        let pq = supabase
          .from('profiles')
          .select('id, email')
          .eq('role', 'student')
          .eq('is_active', true)
        if (t.target_type === 'department' && t.department_id)
          pq = pq.eq('department_id', t.department_id)
        if (t.target_type === 'year' && t.department_id && t.year)
          pq = pq.eq('department_id', t.department_id).eq('year', t.year)
        const { data } = await pq
        recipients = recipients.concat((data ?? []) as typeof recipients)
      }

      // Exclude users who have acknowledged.
      const { data: acks } = await supabase
        .from('acknowledgments')
        .select('user_id')
        .eq('notice_id', n.id)
      const acked = new Set((acks ?? []).map((a) => a.user_id))

      // Exclude users already reminded in last 24h.
      const { data: lastNotifs } = await supabase
        .from('notifications')
        .select('user_id')
        .eq('notice_id', n.id)
        .eq('type', 'ack_reminder')
        .gte('created_at', since)
      const reminded24 = new Set((lastNotifs ?? []).map((r) => r.user_id))

      const pending = recipients.filter((r) => !acked.has(r.id) && !reminded24.has(r.id))
      if (pending.length === 0) continue

      await supabase.from('notifications').insert(
        pending.map((p) => ({
          user_id: p.id,
          notice_id: n.id,
          type: 'ack_reminder',
          title: `Reminder: ${n.title}`,
          body: 'This notice requires your acknowledgment.',
        })),
      )
      reminded += pending.length
    }

    return new Response(JSON.stringify({ ok: true, reminded }), {
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 500 })
  }
})
