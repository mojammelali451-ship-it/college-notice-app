import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { Bell, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import { fromNow } from '@/lib/utils'
import { EmptyState } from '@/components/shared/EmptyState'
import type { AppNotification } from '@/types'

interface Props {
  open: boolean
  onClose: () => void
}

export function NotificationsPanel({ open, onClose }: Props) {
  const user = useAuthStore((s) => s.user)
  const qc = useQueryClient()

  const { data = [] } = useQuery({
    queryKey: ['notifications', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user!.id)
        .order('created_at', { ascending: false })
        .limit(30)
      return (data ?? []) as AppNotification[]
    },
  })

  // Realtime subscription for the current user
  useEffect(() => {
    if (!user) return
    const ch = supabase
      .channel(`notif:${user.id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` },
        () => qc.invalidateQueries({ queryKey: ['notifications', user.id] }),
      )
      .subscribe()
    return () => {
      void supabase.removeChannel(ch)
    }
  }, [user, qc])

  const markAllRead = async () => {
    if (!user) return
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', user.id)
      .eq('is_read', false)
    qc.invalidateQueries({ queryKey: ['notifications', user.id] })
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <aside className="relative w-full sm:w-96 bg-white h-full flex flex-col">
        <header className="flex items-center justify-between p-4 border-b border-line">
          <h2 className="font-semibold">Notifications</h2>
          <button onClick={onClose} aria-label="Close" className="p-1 rounded-md hover:bg-bg">
            <X className="size-4" />
          </button>
        </header>
        <div className="p-3 border-b border-line text-sm">
          <button onClick={markAllRead} className="text-primary hover:underline">
            Mark all as read
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">
          {data.length === 0 ? (
            <EmptyState icon={Bell} title="You're all caught up!" />
          ) : (
            <ul className="divide-y divide-line">
              {data.map((n) => (
                <li key={n.id}>
                  <Link
                    to={n.notice_id ? `/notice/${n.notice_id}` : '#'}
                    onClick={onClose}
                    className={`block p-4 hover:bg-bg ${!n.is_read ? 'bg-primary-50/40' : ''}`}
                  >
                    <div className="text-sm font-medium">{n.title}</div>
                    {n.body && <div className="text-sm text-muted line-clamp-2">{n.body}</div>}
                    <div className="text-xs text-muted mt-1">{fromNow(n.created_at)}</div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    </div>
  )
}
