import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Users, Megaphone, Eye, AlertTriangle, Plus } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { StatCard } from '@/components/admin/StatCard'
import { Button } from '@/components/ui/Button'
import { formatDate } from '@/lib/utils'
import type { NoticeWithStats } from '@/types'

export function AdminDashboardPage() {
  const { data: notices = [] } = useQuery({
    queryKey: ['admin-notices'],
    queryFn: async () => {
      const { data } = await supabase
        .from('notices_with_stats')
        .select('*')
        .order('published_at', { ascending: false })
        .limit(50)
      return (data ?? []) as NoticeWithStats[]
    },
  })

  const { data: userCount = 0 } = useQuery({
    queryKey: ['user-count'],
    queryFn: async () => {
      const { count } = await supabase
        .from('profiles')
        .select('id', { count: 'exact', head: true })
      return count ?? 0
    },
  })

  const published = notices.filter((n) => n.status === 'published')
  const lowEngagement = published.filter((n) => n.read_count < 5)
  const avgReads = published.length
    ? Math.round(published.reduce((s, n) => s + n.read_count, 0) / published.length)
    : 0

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold">Admin dashboard</h1>
          <p className="text-sm text-muted">Cross-department overview.</p>
        </div>
        <Link to="/admin/notices/create">
          <Button>
            <Plus className="size-4" /> College-wide notice
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard icon={Users} value={userCount} label="Total users" />
        <StatCard icon={Megaphone} value={published.length} label="Notices published" />
        <StatCard icon={Eye} value={avgReads} label="Avg reads / notice" />
        <StatCard icon={AlertTriangle} value={lowEngagement.length} label="Low engagement" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <section className="lg:col-span-3 card overflow-hidden">
          <h2 className="font-semibold p-4 border-b border-line">Recent notices</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-bg text-xs uppercase text-muted">
                <tr className="text-left">
                  <th className="p-3">Title</th>
                  <th className="p-3">Department</th>
                  <th className="p-3">Reads</th>
                  <th className="p-3">Published</th>
                </tr>
              </thead>
              <tbody>
                {notices.slice(0, 10).map((n) => (
                  <tr key={n.id} className="border-t border-line">
                    <td className="p-3 font-medium">{n.title}</td>
                    <td className="p-3 text-muted">{n.department_name ?? 'College-wide'}</td>
                    <td className="p-3">{n.read_count}</td>
                    <td className="p-3 text-muted">{formatDate(n.published_at, 'PP')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <aside className="lg:col-span-2 card">
          <h2 className="font-semibold mb-3 flex items-center gap-2">
            <AlertTriangle className="size-4 text-warning" /> Low engagement
          </h2>
          {lowEngagement.length === 0 ? (
            <p className="text-sm text-muted">All notices have healthy read rates.</p>
          ) : (
            <ul className="space-y-2">
              {lowEngagement.slice(0, 6).map((n) => (
                <li key={n.id} className="text-sm flex justify-between border-b border-line pb-2">
                  <span className="truncate pr-3">{n.title}</span>
                  <span className="text-warning shrink-0">{n.read_count} reads</span>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </div>
  )
}
