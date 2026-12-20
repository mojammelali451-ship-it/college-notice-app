import { useEffect, useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Megaphone } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import { useStudentFeed } from '@/hooks/useNotices'
import { NoticeCard } from '@/components/notices/NoticeCard'
import { FilterBar, type FeedFilters } from '@/components/notices/FilterBar'
import { SearchBar } from '@/components/notices/SearchBar'
import { NoticeCardSkeleton } from '@/components/shared/Skeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { greeting } from '@/lib/utils'
import { toast } from 'sonner'

export function FeedPage() {
  const { profile, user } = useAuthStore()
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState<FeedFilters>({ categoryIds: [], status: 'all' })

  const { data: notices = [], isLoading } = useStudentFeed(user?.id)

  const { data: reads = [] } = useQuery({
    queryKey: ['my-reads', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from('notice_reads')
        .select('notice_id')
        .eq('user_id', user!.id)
      return (data ?? []).map((r) => r.notice_id as string)
    },
  })

  const { data: bookmarks = [] } = useQuery({
    queryKey: ['my-bookmarks', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from('bookmarks')
        .select('notice_id')
        .eq('user_id', user!.id)
      return (data ?? []).map((b) => b.notice_id as string)
    },
  })

  const { data: acks = [] } = useQuery({
    queryKey: ['my-acks', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from('acknowledgments')
        .select('notice_id')
        .eq('user_id', user!.id)
      return (data ?? []).map((a) => a.notice_id as string)
    },
  })

  // Realtime: refetch feed when new notices arrive.
  useEffect(() => {
    if (!user) return
    const ch = supabase
      .channel('feed-notices')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notices' },
        (payload) => {
          qc.invalidateQueries({ queryKey: ['feed', user.id] })
          const n = payload.new as { title?: string }
          if (n?.title) toast.info(`New notice: ${n.title}`)
        },
      )
      .subscribe()
    return () => {
      void supabase.removeChannel(ch)
    }
  }, [user, qc])

  const visible = useMemo(() => {
    return notices.filter((n) => {
      if (filters.categoryIds.length && !filters.categoryIds.includes(n.category_id ?? ''))
        return false
      if (filters.status === 'unread' && reads.includes(n.id)) return false
      if (filters.status === 'read' && !reads.includes(n.id)) return false
      if (filters.status === 'bookmarked' && !bookmarks.includes(n.id)) return false
      if (filters.from && n.published_at && new Date(n.published_at) < new Date(filters.from))
        return false
      if (filters.to && n.published_at && new Date(n.published_at) > new Date(filters.to))
        return false
      if (search) {
        const q = search.toLowerCase()
        if (!n.title.toLowerCase().includes(q) && !n.body.toLowerCase().includes(q))
          return false
      }
      return true
    })
  }, [notices, reads, bookmarks, filters, search])

  const unread = notices.filter((n) => !reads.includes(n.id)).length

  return (
    <div className="max-w-3xl mx-auto px-4 py-6">
      <div className="mb-4">
        <h1 className="text-xl font-bold">
          {greeting()}, {profile?.full_name?.split(' ')[0]}
        </h1>
        <p className="text-sm text-muted">
          {unread > 0 ? `${unread} unread notice${unread === 1 ? '' : 's'}` : 'No unread notices'}
        </p>
      </div>
      <div className="space-y-3 mb-4">
        <SearchBar value={search} onChange={setSearch} />
        <FilterBar value={filters} onChange={setFilters} />
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <NoticeCardSkeleton />
          <NoticeCardSkeleton />
          <NoticeCardSkeleton />
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title="No notices yet"
          description="When notices are posted to your department or year, they'll appear here."
        />
      ) : (
        <ul className="space-y-3">
          {visible.map((n) => (
            <li key={n.id}>
              <NoticeCard
                notice={n}
                isRead={reads.includes(n.id)}
                isBookmarked={bookmarks.includes(n.id)}
                isAcknowledged={acks.includes(n.id)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
