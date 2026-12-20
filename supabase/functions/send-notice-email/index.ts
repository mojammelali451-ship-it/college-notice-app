// supabase/functions/send-notice-email/index.ts
//
// Trigger: Supabase Database Webhook on notices table when status -> 'published'.
// Or invoke manually from an admin action.
//
// 1. Receive notice_id from webhook payload (or body).
// 2. Query targeted students with notif_email = true & frequency = 'immediate'.
// 3. Send via Resend.
// 4. Create rows in notifications table for all targeted users.
// 5. Trigger push to users with push subscriptions.

import { createClient } from 'jsr:@supabase/supabase-js@2'

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')!
const APP_URL = Deno.env.get('APP_URL') ?? 'http://localhost:5173'
const FROM = Deno.env.get('EMAIL_FROM') ?? 'CollegeNotices <noreply@collegenotices.app>'

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
)

interface Payload {
  notice_id?: string
  record?: { id: string; status: string }
}

Deno.serve(async (req) => {
  try {
    const body: Payload = await req.json().catch(() => ({}))
    const noticeId = body.notice_id ?? body.record?.id
    if (!noticeId) return new Response('Missing notice_id', { status: 400 })

    // Fetch notice + targets
    const { data: notice } = await supabase
      .from('notices_with_stats')
      .select('*')
      .eq('id', noticeId)
      .single()
    if (!notice || notice.status !== 'published') {
      return new Response('Notice not eligible', { status: 200 })
    }
    const { data: targets } = await supabase
      .from('notice_targets')
      .select('*')
      .eq('notice_id', noticeId)

    // Build set of targeted students.
    let recipients: { id: string; email: string; notif_email: boolean; notif_email_frequency: string }[] = []
    for (const t of targets ?? []) {
      let q = supabase
        .from('profiles')
        .select('id, email, notif_email, notif_email_frequency')
        .eq('role', 'student')
        .eq('is_active', true)
      if (t.target_type === 'department' && t.department_id) q = q.eq('department_id', t.department_id)
      if (t.target_type === 'year' && t.department_id && t.year)
        q = q.eq('department_id', t.department_id).eq('year', t.year)
      const { data } = await q
      recipients = recipients.concat((data ?? []) as typeof recipients)
    }
    // Dedupe.
    recipients = Array.from(new Map(recipients.map((r) => [r.id, r])).values())

    // 4. Notifications
    if (recipients.length) {
      const notifications = recipients.map((r) => ({
        user_id: r.id,
        notice_id: noticeId,
        type: 'new_notice',
        title: notice.title,
        body: (notice.body as string).replace(/<[^>]+>/g, '').slice(0, 200),
      }))
      await supabase.from('notifications').insert(notifications)
    }

    // 2/3. Email (immediate only)
    const immediate = recipients.filter(
      (r) => r.notif_email && r.notif_email_frequency === 'immediate',
    )
    for (const r of immediate) {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: FROM,
          to: r.email,
          subject: `[${notice.category_name ?? 'Notice'}] ${notice.title}`,
          html: `
            <h2>${notice.title}</h2>
            <p>${(notice.body as string).slice(0, 600)}…</p>
            <p><a href="${APP_URL}/notice/${noticeId}"
                  style="display:inline-block;padding:8px 14px;background:#1D4ED8;color:#fff;text-decoration:none;border-radius:6px">
              View notice
            </a></p>
            <p style="color:#64748B;font-size:12px">You're receiving this because you're subscribed to college notices.</p>
          `,
        }),
      })
    }

    // 5. Push (placeholder — production: use web-push)
    return new Response(JSON.stringify({ ok: true, sent: immediate.length }), {
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 500 })
  }
})
