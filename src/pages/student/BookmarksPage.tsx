import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Bookmark } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import { NoticeCard } from '@/components/notices/NoticeCard'
import { EmptyState } from '@/components/shared/EmptyState'
import { Button } from '@/components/ui/Button'
import type { NoticeWithStats } from '@/types'

export function BookmarksPage() {
  const user = useAuthStore((s) => s.user)
  const { data = [], isLoading } = useQuery({
    queryKey: ['bookmarks', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data: marks } = await supabase
        .from('bookmarks')
        .select('notice_id')
        .eq('user_id', user!.id)
        .order('created_at', { ascending: false })
      const ids = (marks ?? []).map((m) => m.notice_id as string)
      if (!ids.length) return [] as NoticeWithStats[]
      const { data: notices } = await supabase
        .from('notices_with_stats')
        .select('*')
        .in('id', ids)
      // Preserve bookmark order.
      const map = new Map((notices ?? []).map((n) => [n.id as string, n]))
      return ids
        .map((id) => map.get(id))
        .filter(Boolean) as unknown as NoticeWithStats[]
    },
  })

  return (
    <div className="max-w-3xl mx-auto px-4 py-6">
      <h1 className="text-xl font-bold mb-4">Bookmarks</h1>
      {isLoading ? (
        <p className="text-sm text-muted">Loading…</p>
      ) : data.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No bookmarks yet"
          description="Save notices for later — bookmark any notice."
          action={
            <Link to="/feed">
              <Button>Browse feed</Button>
            </Link>
          }
        />
      ) : (
        <ul className="space-y-3">
          {data.map((n) => (
            <li key={n.id}>
              <NoticeCard notice={n} isBookmarked />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
