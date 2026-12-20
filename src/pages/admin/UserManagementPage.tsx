import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import Papa from 'papaparse'
import { Plus, Upload } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { toast } from 'sonner'
import type { Department, Profile, Role } from '@/types'

export function UserManagementPage() {
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState<Role | 'all'>('all')
  const [showAdd, setShowAdd] = useState(false)
  const [showImport, setShowImport] = useState(false)

  const { data: users = [] } = useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      const { data } = await supabase
        .from('profiles')
        .select('*, departments(name)')
        .order('created_at', { ascending: false })
      return (data ?? []) as (Profile & { departments?: { name: string } })[]
    },
  })
  const { data: departments = [] } = useQuery({
    queryKey: ['departments'],
    queryFn: async () => (await supabase.from('departments').select('*')).data as Department[],
  })

  const filtered = users.filter(
    (u) =>
      (roleFilter === 'all' || u.role === roleFilter) &&
      (!search ||
        u.full_name.toLowerCase().includes(search.toLowerCase()) ||
        u.email.toLowerCase().includes(search.toLowerCase())),
  )

  const onDeactivate = async (id: string) => {
    if (!confirm('Deactivate this user?')) return
    const { error } = await supabase.from('profiles').update({ is_active: false }).eq('id', id)
    if (error) return toast.error(error.message)
    toast.success('User deactivated')
    qc.invalidateQueries({ queryKey: ['users'] })
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <h1 className="text-xl font-bold">Users</h1>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setShowImport(true)}>
            <Upload className="size-4" /> Bulk import
          </Button>
          <Button onClick={() => setShowAdd(true)}>
            <Plus className="size-4" /> Add user
          </Button>
        </div>
      </div>

      <div className="flex gap-3 mb-4 flex-wrap">
        <Input
          placeholder="Search by name or email"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 min-w-[240px]"
        />
        <Select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value as Role | 'all')}>
          <option value="all">All roles</option>
          <option value="student">Student</option>
          <option value="dept_admin">Dept admin</option>
          <option value="super_admin">Super admin</option>
        </Select>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-bg text-xs uppercase text-muted">
              <tr className="text-left">
                <th className="p-3">Name</th>
                <th className="p-3">Email</th>
                <th className="p-3">Role</th>
                <th className="p-3">Department</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => (
                <tr key={u.id} className="border-t border-line">
                  <td className="p-3 font-medium">{u.full_name}</td>
                  <td className="p-3 text-muted">{u.email}</td>
                  <td className="p-3 capitalize">{u.role.replace('_', ' ')}</td>
                  <td className="p-3 text-muted">{u.departments?.name ?? '—'}</td>
                  <td className="p-3">
                    <span
                      className={`badge ${
                        u.is_active ? 'bg-green-50 text-success' : 'bg-red-50 text-danger'
                      }`}
                    >
                      {u.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="p-3 text-right">
                    {u.is_active && (
                      <button
                        onClick={() => onDeactivate(u.id)}
                        className="text-danger hover:underline text-xs"
                      >
                        Deactivate
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <AddUserDialog
        open={showAdd}
        onClose={() => setShowAdd(false)}
        departments={departments}
      />
      <BulkImportDialog open={showImport} onClose={() => setShowImport(false)} />
    </div>
  )
}

function AddUserDialog({
  open,
  onClose,
  departments,
}: {
  open: boolean
  onClose: () => void
  departments: Department[]
}) {
  const qc = useQueryClient()
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    role: 'student' as Role,
    department_id: '',
    year: '' as '' | '1' | '2' | '3' | '4',
  })

  const submit = async () => {
    // Note: Creating auth users requires the service role key. In production
    // call a secured Edge Function. Here we call supabase.auth.admin which is
    // available only with the service role JWT.
    const { error } = await supabase.functions.invoke('admin-create-user', {
      body: {
        full_name: form.full_name,
        email: form.email,
        role: form.role,
        department_id: form.department_id || null,
        year: form.year ? Number(form.year) : null,
      },
    })
    if (error) return toast.error(error.message)
    toast.success('User created. Welcome email sent.')
    qc.invalidateQueries({ queryKey: ['users'] })
    onClose()
  }

  return (
    <Dialog open={open} onClose={onClose} title="Add user">
      <div className="space-y-3">
        <Input
          label="Full name"
          value={form.full_name}
          onChange={(e) => setForm({ ...form, full_name: e.target.value })}
        />
        <Input
          label="Email"
          type="email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />
        <Select
          label="Role"
          value={form.role}
          onChange={(e) => setForm({ ...form, role: e.target.value as Role })}
        >
          <option value="student">Student</option>
          <option value="dept_admin">Department admin</option>
          <option value="super_admin">Super admin</option>
        </Select>
        <Select
          label="Department"
          value={form.department_id}
          onChange={(e) => setForm({ ...form, department_id: e.target.value })}
        >
          <option value="">—</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </Select>
        {form.role === 'student' && (
          <Select
            label="Year"
            value={form.year}
            onChange={(e) => setForm({ ...form, year: e.target.value as typeof form.year })}
          >
            <option value="">—</option>
            <option value="1">1st</option>
            <option value="2">2nd</option>
            <option value="3">3rd</option>
            <option value="4">Final</option>
          </Select>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit}>Create</Button>
        </div>
      </div>
    </Dialog>
  )
}

function BulkImportDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [rows, setRows] = useState<Record<string, string>[]>([])

  const onFile = (file: File) => {
    Papa.parse<Record<string, string>>(file, {
      header: true,
      complete: (r) => setRows(r.data),
    })
  }

  const confirm = async () => {
    const { error } = await supabase.functions.invoke('admin-bulk-create-users', {
      body: { rows },
    })
    if (error) return toast.error(error.message)
    toast.success(`${rows.length} users created`)
    onClose()
  }

  const downloadTemplate = () => {
    const csv = Papa.unparse([
      { full_name: 'Jane Doe', email: 'jane@college.edu', role: 'student', department: 'Computer Science', year: '2' },
    ])
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'users-template.csv'
    a.click()
  }

  return (
    <Dialog open={open} onClose={onClose} title="Bulk import users" size="lg">
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <Button variant="ghost" onClick={downloadTemplate}>
            Download template
          </Button>
          <input
            type="file"
            accept=".csv"
            onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])}
          />
        </div>
        {rows.length > 0 && (
          <div className="border border-line rounded-md max-h-64 overflow-auto">
            <table className="w-full text-xs">
              <thead className="bg-bg sticky top-0">
                <tr>
                  {Object.keys(rows[0]).map((k) => (
                    <th key={k} className="p-2 text-left text-muted uppercase">
                      {k}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} className="border-t border-line">
                    {Object.values(r).map((v, j) => (
                      <td key={j} className="p-2">
                        {v}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={confirm} disabled={rows.length === 0}>
            Import {rows.length} users
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
