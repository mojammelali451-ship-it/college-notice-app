import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Megaphone, FileEdit, BarChart3, ListChecks, Plus } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import { StatCard } from '@/components/admin/StatCard'
import { Button } from '@/components/ui/Button'
import { formatDate } from '@/lib/utils'
import type { NoticeStatus, NoticeWithStats } from '@/types'

const tabs: { key: NoticeStatus | 'all'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'draft', label: 'Draft' },
  { key: 'published', label: 'Published' },
  { key: 'scheduled', label: 'Scheduled' },
  { key: 'archived', label: 'Archived' },
]

export function DeptDashboardPage() {
  const profile = useAuthStore((s) => s.profile)
  const [tab, setTab] = useState<NoticeStatus | 'all'>('all')

  const { data: notices = [] } = useQuery({
    queryKey: ['dept-notices', profile?.department_id, tab],
    enabled: !!profile?.department_id,
    queryFn: async () => {
      let q = supabase
        .from('notices_with_stats')
        .select('*')
        .eq('department_id', profile!.department_id!)
        .order('created_at', { ascending: false })
      if (tab !== 'all') q = q.eq('status', tab)
      const { data } = await q
      return (data ?? []) as NoticeWithStats[]
    },
  })

  const published = notices.filter((n) => n.status === 'published')
  const active = published.filter(
    (n) => !n.expires_at || new Date(n.expires_at) > new Date(),
  )

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold">Department dashboard</h1>
          <p className="text-sm text-muted">Manage notices for your department.</p>
        </div>
        <Link to="/dept/notices/create">
          <Button>
            <Plus className="size-4" /> Create notice
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <StatCard icon={Megaphone} value={published.length} label="Published" />
        <StatCard icon={ListChecks} value={active.length} label="Active" />
        <StatCard
          icon={BarChart3}
          value={notices.filter((n) => n.requires_ack).length}
          label="Need acknowledgment"
        />
      </div>

      <div className="card overflow-hidden">
        <div className="flex border-b border-line overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`px-4 py-3 text-sm whitespace-nowrap border-b-2 ${
                tab === t.key
                  ? 'border-primary text-primary font-medium'
                  : 'border-transparent text-muted hover:text-ink'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-bg">
              <tr className="text-left text-xs uppercase text-muted">
                <th className="p-3">Title</th>
                <th className="p-3">Category</th>
                <th className="p-3">Status</th>
                <th className="p-3">Published</th>
                <th className="p-3">Views</th>
                <th className="p-3">Ack</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {notices.map((n) => (
                <tr key={n.id} className="border-t border-line hover:bg-primary-50/40">
                  <td className="p-3 font-medium">{n.title}</td>
                  <td className="p-3">{n.category_name ?? '—'}</td>
                  <td className="p-3 capitalize">{n.status}</td>
                  <td className="p-3 text-muted">
                    {n.published_at ? formatDate(n.published_at, 'PP') : '—'}
                  </td>
                  <td className="p-3">{n.read_count}</td>
                  <td className="p-3">{n.ack_count}</td>
                  <td className="p-3">
                    <div className="flex gap-2 justify-end">
                      <Link
                        to={`/dept/notices/${n.id}/edit`}
                        className="text-muted hover:text-ink p-1.5 rounded-md hover:bg-bg"
                        aria-label="Edit"
                      >
                        <FileEdit className="size-4" />
                      </Link>
                      <Link
                        to={`/dept/notices/${n.id}/analytics`}
                        className="text-muted hover:text-ink p-1.5 rounded-md hover:bg-bg"
                        aria-label="Analytics"
                      >
                        <BarChart3 className="size-4" />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
              {notices.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-muted">
                    No notices yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
