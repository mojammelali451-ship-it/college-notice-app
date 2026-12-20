import { Link } from 'react-router-dom'
import { Bookmark, Paperclip, Pin, CheckCircle2 } from 'lucide-react'
import { useToggleBookmark } from '@/hooks/useNotices'
import { useAuthStore } from '@/store/authStore'
import { cn, fromNow } from '@/lib/utils'
import { CategoryBadge } from './CategoryBadge'
import type { NoticeWithStats } from '@/types'

interface Props {
  notice: NoticeWithStats
  isRead?: boolean
  isBookmarked?: boolean
  isAcknowledged?: boolean
}

export function NoticeCard({ notice, isRead, isBookmarked, isAcknowledged }: Props) {
  const user = useAuthStore((s) => s.user)
  const toggle = useToggleBookmark()
  const preview = notice.body.replace(/<[^>]+>/g, '').slice(0, 160)
  const expiresSoon =
    notice.expires_at && new Date(notice.expires_at).getTime() - Date.now() < 24 * 3600 * 1000

  return (
    <Link
      to={`/notice/${notice.id}`}
      className={cn(
        'block relative card p-4 md:p-5 hover:shadow-md transition-shadow',
        !isRead && 'border-l-4 border-l-primary bg-primary-50/40',
      )}
    >
      <div className="flex items-start justify-between gap-3 mb-2">
        <CategoryBadge
          name={notice.category_name}
          color={notice.category_color}
          bg={notice.category_bg_color}
        />
        <div className="flex items-center gap-1">
          {notice.is_pinned && <Pin className="size-4 text-warning" aria-label="Pinned" />}
          <button
            type="button"
            aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark'}
            onClick={(e) => {
              e.preventDefault()
              if (!user) return
              toggle.mutate({
                noticeId: notice.id,
                userId: user.id,
                isBookmarked: !!isBookmarked,
              })
            }}
            className="p-1 rounded-md text-muted hover:text-primary hover:bg-bg"
          >
            <Bookmark
              className={cn('size-4', isBookmarked && 'fill-primary text-primary')}
            />
          </button>
        </div>
      </div>
      <h3 className="text-base font-semibold text-ink line-clamp-2 mb-1">{notice.title}</h3>
      <p className="text-sm text-muted line-clamp-2 mb-3">{preview}</p>
      <div className="flex items-center gap-3 text-xs text-muted">
        {notice.attachment_count > 0 && (
          <span className="inline-flex items-center gap-1">
            <Paperclip className="size-3.5" /> {notice.attachment_count}
          </span>
        )}
        {notice.department_name && <span>{notice.department_name}</span>}
        <span>·</span>
        <span>{fromNow(notice.published_at)}</span>
        {expiresSoon && (
          <span className="ml-auto text-warning font-medium">Expires soon</span>
        )}
      </div>
      {isAcknowledged && (
        <div className="absolute bottom-2 right-2 text-success inline-flex items-center gap-1 text-xs font-medium">
          <CheckCircle2 className="size-4" /> Acknowledged
        </div>
      )}
    </Link>
  )
}
