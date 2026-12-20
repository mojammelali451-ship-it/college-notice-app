import { useState } from 'react'
import { SlidersHorizontal } from 'lucide-react'
import { Dialog } from '@/components/ui/Dialog'
import { Button } from '@/components/ui/Button'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Category } from '@/types'
import { cn } from '@/lib/utils'

export interface FeedFilters {
  categoryIds: string[]
  status: 'all' | 'unread' | 'read' | 'bookmarked'
  from?: string
  to?: string
}

interface Props {
  value: FeedFilters
  onChange: (next: FeedFilters) => void
}

export function FilterBar({ value, onChange }: Props) {
  const [open, setOpen] = useState(false)
  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const { data } = await supabase.from('categories').select('*').order('name')
      return (data ?? []) as Category[]
    },
  })

  const toggleCat = (id: string) =>
    onChange({
      ...value,
      categoryIds: value.categoryIds.includes(id)
        ? value.categoryIds.filter((c) => c !== id)
        : [...value.categoryIds, id],
    })

  return (
    <div className="flex items-center gap-2 overflow-x-auto py-2 -mx-1 px-1">
      {categories.map((c) => (
        <button
          key={c.id}
          onClick={() => toggleCat(c.id)}
          className={cn(
            'shrink-0 px-3 py-1 rounded-full border text-xs font-medium transition-colors',
            value.categoryIds.includes(c.id)
              ? 'border-primary bg-primary text-white'
              : 'border-line bg-white text-ink hover:bg-bg',
          )}
        >
          {c.name}
        </button>
      ))}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="More filters"
        className="ml-auto shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-line bg-white text-sm hover:bg-bg"
      >
        <SlidersHorizontal className="size-4" /> Filters
      </button>

      <Dialog open={open} onClose={() => setOpen(false)} title="Filters">
        <div className="space-y-4">
          <div>
            <label className="label">Status</label>
            <select
              className="input"
              value={value.status}
              onChange={(e) =>
                onChange({ ...value, status: e.target.value as FeedFilters['status'] })
              }
            >
              <option value="all">All</option>
              <option value="unread">Unread</option>
              <option value="read">Read</option>
              <option value="bookmarked">Bookmarked</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">From</label>
              <input
                type="date"
                className="input"
                value={value.from ?? ''}
                onChange={(e) => onChange({ ...value, from: e.target.value || undefined })}
              />
            </div>
            <div>
              <label className="label">To</label>
              <input
                type="date"
                className="input"
                value={value.to ?? ''}
                onChange={(e) => onChange({ ...value, to: e.target.value || undefined })}
              />
            </div>
          </div>
          <div className="flex justify-between pt-2">
            <Button
              variant="ghost"
              onClick={() =>
                onChange({ categoryIds: [], status: 'all', from: undefined, to: undefined })
              }
            >
              Clear
            </Button>
            <Button onClick={() => setOpen(false)}>Apply</Button>
          </div>
        </div>
      </Dialog>
    </div>
  )
}
