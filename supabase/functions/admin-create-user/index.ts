// supabase/functions/admin-create-user/index.ts
//
// Creates an auth user + profile, generates a temp password, and emails a
// password-reset link so the user can set their own password on first login.
//
// Requires SUPABASE_SERVICE_ROLE_KEY (service role).
// Auth check: only callers with role = 'super_admin' may invoke.

import { createClient } from 'jsr:@supabase/supabase-js@2'

const admin = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
)

interface Payload {
  full_name: string
  email: string
  role: 'student' | 'dept_admin' | 'super_admin'
  department_id?: string | null
  year?: number | null
}

Deno.serve(async (req) => {
  try {
    // Verify caller is a super admin.
    const authHeader = req.headers.get('Authorization') ?? ''
    const jwt = authHeader.replace('Bearer ', '')
    const { data: u } = await admin.auth.getUser(jwt)
    if (!u?.user) return new Response('Unauthorized', { status: 401 })
    const { data: profile } = await admin
      .from('profiles')
      .select('role')
      .eq('id', u.user.id)
      .single()
    if (profile?.role !== 'super_admin') return new Response('Forbidden', { status: 403 })

    const body: Payload = await req.json()
    const tempPassword = crypto.randomUUID().slice(0, 12) + 'Aa1!'

    const { data: created, error } = await admin.auth.admin.createUser({
      email: body.email,
      password: tempPassword,
      email_confirm: true,
      user_metadata: {
        full_name: body.full_name,
        role: body.role,
        department_id: body.department_id ?? '',
        year: body.year ?? '',
      },
    })
    if (error) return new Response(error.message, { status: 400 })

    // Patch profile (handle_new_user trigger created it, but with metadata only).
    await admin
      .from('profiles')
      .update({
        full_name: body.full_name,
        role: body.role,
        department_id: body.department_id ?? null,
        year: body.year ?? null,
      })
      .eq('id', created.user.id)

    // Send password reset link so they can set a new password on first login.
    await admin.auth.admin.generateLink({ type: 'recovery', email: body.email })

    return new Response(JSON.stringify({ ok: true, user_id: created.user.id }), {
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 500 })
  }
})
