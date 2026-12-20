// supabase/functions/admin-bulk-create-users/index.ts
//
// Accepts an array of rows from a CSV (parsed client-side):
// [{ full_name, email, role, department, year }]
// For each row, creates an auth user + profile, looks up department by name,
// and records any errors. Returns counts + error report.

import { createClient } from 'jsr:@supabase/supabase-js@2'

const admin = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
)

interface Row {
  full_name: string
  email: string
  role: string
  department?: string
  year?: string | number
}

Deno.serve(async (req) => {
  try {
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

    const { rows }: { rows: Row[] } = await req.json()
    if (!Array.isArray(rows)) return new Response('Bad payload', { status: 400 })

    const { data: depts } = await admin.from('departments').select('id, name')
    const deptByName = new Map((depts ?? []).map((d) => [d.name.toLowerCase(), d.id as string]))

    const errors: { row: number; email?: string; error: string }[] = []
    let created = 0

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i]
      try {
        const department_id = r.department ? deptByName.get(r.department.toLowerCase()) : null
        const year = r.year ? Number(r.year) : null
        const password = crypto.randomUUID().slice(0, 12) + 'Aa1!'

        const { data: c, error: cErr } = await admin.auth.admin.createUser({
          email: r.email,
          password,
          email_confirm: true,
          user_metadata: { full_name: r.full_name, role: r.role },
        })
        if (cErr) throw cErr

        await admin
          .from('profiles')
          .update({
            full_name: r.full_name,
            role: r.role as 'student' | 'dept_admin' | 'super_admin',
            department_id: department_id ?? null,
            year,
          })
          .eq('id', c.user.id)

        await admin.auth.admin.generateLink({ type: 'recovery', email: r.email })
        created++
      } catch (e) {
        errors.push({ row: i + 1, email: r.email, error: String(e) })
      }
    }

    return new Response(JSON.stringify({ ok: true, created, errors }), {
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 500 })
  }
})
