import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, FileEdit, Trash2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Input } from '@/components/ui/Input'
import { toast } from 'sonner'
import type { Department } from '@/types'

export function DepartmentManagementPage() {
  const qc = useQueryClient()
  const [editing, setEditing] = useState<Department | null>(null)
  const [creating, setCreating] = useState(false)

  const { data: departments = [] } = useQuery({
    queryKey: ['departments'],
    queryFn: async () => (await supabase.from('departments').select('*').order('name')).data as Department[],
  })
  const { data: counts = {} } = useQuery({
    queryKey: ['dept-user-counts'],
    queryFn: async () => {
      const { data } = await supabase.from('profiles').select('department_id, role')
      const m: Record<string, { faculty: number; students: number }> = {}
      ;(data ?? []).forEach((p) => {
        const k = (p.department_id as string) ?? '_none'
        if (!m[k]) m[k] = { faculty: 0, students: 0 }
        if (p.role === 'student') m[k].students++
        else if (p.role === 'dept_admin') m[k].faculty++
      })
      return m
    },
  })

  const onDelete = async (id: string) => {
    if ((counts[id]?.students ?? 0) + (counts[id]?.faculty ?? 0) > 0) {
      return toast.error('Cannot delete — department has active users.')
    }
    if (!confirm('Delete department?')) return
    const { error } = await supabase.from('departments').delete().eq('id', id)
    if (error) return toast.error(error.message)
    toast.success('Deleted')
    qc.invalidateQueries({ queryKey: ['departments'] })
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold">Departments</h1>
        <Button onClick={() => setCreating(true)}>
          <Plus className="size-4" /> Add department
        </Button>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-bg text-xs uppercase text-muted">
            <tr className="text-left">
              <th className="p-3">Name</th>
              <th className="p-3">Faculty</th>
              <th className="p-3">Students</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {departments.map((d) => (
              <tr key={d.id} className="border-t border-line">
                <td className="p-3 font-medium">{d.name}</td>
                <td className="p-3">{counts[d.id]?.faculty ?? 0}</td>
                <td className="p-3">{counts[d.id]?.students ?? 0}</td>
                <td className="p-3 text-right">
                  <button
                    onClick={() => setEditing(d)}
                    aria-label="Edit"
                    className="p-1 rounded-md hover:bg-bg"
                  >
                    <FileEdit className="size-4" />
                  </button>
                  <button
                    onClick={() => onDelete(d.id)}
                    aria-label="Delete"
                    className="p-1 rounded-md hover:bg-bg text-danger"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <DeptFormDialog
        open={creating || !!editing}
        onClose={() => {
          setCreating(false)
          setEditing(null)
        }}
        existing={editing}
      />
    </div>
  )
}

function DeptFormDialog({
  open,
  onClose,
  existing,
}: {
  open: boolean
  onClose: () => void
  existing: Department | null
}) {
  const [name, setName] = useState(existing?.name ?? '')
  const qc = useQueryClient()

  const save = async () => {
    if (!name.trim()) return toast.error('Name required')
    const payload = { name: name.trim() }
    const { error } = existing
      ? await supabase.from('departments').update(payload).eq('id', existing.id)
      : await supabase.from('departments').insert(payload)
    if (error) return toast.error(error.message)
    qc.invalidateQueries({ queryKey: ['departments'] })
    toast.success('Saved')
    onClose()
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={existing ? 'Edit department' : 'Add department'}
    >
      <div className="space-y-3">
        <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} />
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save}>Save</Button>
        </div>
      </div>
    </Dialog>
  )
}
