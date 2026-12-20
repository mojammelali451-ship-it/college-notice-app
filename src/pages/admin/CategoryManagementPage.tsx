import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, FileEdit, Trash2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { toast } from 'sonner'
import type { Category } from '@/types'

export function CategoryManagementPage() {
  const qc = useQueryClient()
  const [editing, setEditing] = useState<Category | null>(null)
  const [creating, setCreating] = useState(false)

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await supabase.from('categories').select('*').order('name')).data as Category[],
  })

  const { data: counts = {} } = useQuery({
    queryKey: ['cat-usage'],
    queryFn: async () => {
      const { data } = await supabase.from('notices').select('category_id')
      const m: Record<string, number> = {}
      ;(data ?? []).forEach((n) => {
        const k = n.category_id as string
        if (k) m[k] = (m[k] ?? 0) + 1
      })
      return m
    },
  })

  const onDelete = async (cat: Category) => {
    if ((counts[cat.id] ?? 0) > 0)
      return toast.error('Cannot delete — category is in use. Reassign notices first.')
    if (!confirm('Delete category?')) return
    const { error } = await supabase.from('categories').delete().eq('id', cat.id)
    if (error) return toast.error(error.message)
    qc.invalidateQueries({ queryKey: ['categories'] })
    toast.success('Deleted')
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold">Categories</h1>
        <Button onClick={() => setCreating(true)}>
          <Plus className="size-4" /> Add category
        </Button>
      </div>
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-bg text-xs uppercase text-muted">
            <tr className="text-left">
              <th className="p-3">Name</th>
              <th className="p-3">Preview</th>
              <th className="p-3">Used</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((c) => (
              <tr key={c.id} className="border-t border-line">
                <td className="p-3 font-medium">{c.name}</td>
                <td className="p-3">
                  <Badge color={c.color} bg={c.bg_color}>
                    {c.name}
                  </Badge>
                </td>
                <td className="p-3">{counts[c.id] ?? 0}</td>
                <td className="p-3 text-right">
                  <button
                    onClick={() => setEditing(c)}
                    aria-label="Edit"
                    className="p-1 rounded-md hover:bg-bg"
                  >
                    <FileEdit className="size-4" />
                  </button>
                  <button
                    onClick={() => onDelete(c)}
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

      <CategoryDialog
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

function CategoryDialog({
  open,
  onClose,
  existing,
}: {
  open: boolean
  onClose: () => void
  existing: Category | null
}) {
  const qc = useQueryClient()
  const [form, setForm] = useState({
    name: existing?.name ?? '',
    color: existing?.color ?? '#1D4ED8',
    bg_color: existing?.bg_color ?? '#EFF6FF',
  })

  const save = async () => {
    const { error } = existing
      ? await supabase.from('categories').update(form).eq('id', existing.id)
      : await supabase.from('categories').insert(form)
    if (error) return toast.error(error.message)
    qc.invalidateQueries({ queryKey: ['categories'] })
    onClose()
  }

  return (
    <Dialog open={open} onClose={onClose} title={existing ? 'Edit category' : 'Add category'}>
      <div className="space-y-3">
        <Input
          label="Name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Text color</label>
            <input
              type="color"
              className="input h-10 p-1"
              value={form.color}
              onChange={(e) => setForm({ ...form, color: e.target.value })}
            />
          </div>
          <div>
            <label className="label">Background</label>
            <input
              type="color"
              className="input h-10 p-1"
              value={form.bg_color}
              onChange={(e) => setForm({ ...form, bg_color: e.target.value })}
            />
          </div>
        </div>
        <div>
          <label className="label">Preview</label>
          <Badge color={form.color} bg={form.bg_color}>
            {form.name || 'Preview'}
          </Badge>
        </div>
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
