import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Bookmark, Download, CheckCircle2, Pin } from 'lucide-react'
import DOMPurify from 'dompurify'
import { useNotice, useAttachments, useMarkRead, useToggleBookmark, useAcknowledge, getAttachmentUrl } from '@/hooks/useNotices'
import { useAuthStore } from '@/store/authStore'
import { Button } from '@/components/ui/Button'
import { CategoryBadge } from '@/components/notices/CategoryBadge'
import { Badge } from '@/components/ui/Badge'
import { bytesToReadable, formatDate } from '@/lib/utils'
import { supabase } from '@/lib/supabase'
import { toast } from 'sonner'

export function NoticeDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const { data: notice, isLoading } = useNotice(id)
  const { data: attachments = [] } = useAttachments(id)
  const markRead = useMarkRead()
  const toggleBookmark = useToggleBookmark()
  const ack = useAcknowledge()
  const [bookmarked, setBookmarked] = useState(false)
  const [acknowledged, setAcknowledged] = useState(false)

  // Mark read on open
  useEffect(() => {
    if (id && user) markRead.mutate({ noticeId: id, userId: user.id })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, user?.id])

  useEffect(() => {
    if (!id || !user) return
    Promise.all([
      supabase.from('bookmarks').select('notice_id').eq('user_id', user.id).eq('notice_id', id),
      supabase
        .from('acknowledgments')
        .select('notice_id')
        .eq('user_id', user.id)
        .eq('notice_id', id),
    ]).then(([b, a]) => {
      setBookmarked((b.data ?? []).length > 0)
      setAcknowledged((a.data ?? []).length > 0)
    })
  }, [id, user])

  const onDownload = async (path: string, filename: string) => {
    const url = await getAttachmentUrl(path)
    if (!url) return toast.error('Could not generate download link')
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.target = '_blank'
    a.click()
  }

  if (isLoading || !notice) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="skeleton h-6 w-24 mb-4" />
        <div className="skeleton h-8 w-3/4 mb-3" />
        <div className="skeleton h-4 w-1/2 mb-6" />
        <div className="skeleton h-4 w-full mb-2" />
        <div className="skeleton h-4 w-full mb-2" />
        <div className="skeleton h-4 w-3/4" />
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-6">
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink mb-4"
      >
        <ArrowLeft className="size-4" /> Back
      </button>

      <div className="flex items-center gap-2 flex-wrap mb-3">
        <CategoryBadge
          name={notice.category_name}
          color={notice.category_color}
          bg={notice.category_bg_color}
        />
        {notice.is_pinned && (
          <Badge color="#D97706" bg="#FFFBEB">
            <Pin className="size-3 mr-1" /> Pinned
          </Badge>
        )}
        {notice.requires_ack && (
          <Badge color="#1D4ED8" bg="#EFF6FF">
            Requires acknowledgment
          </Badge>
        )}
      </div>

      <h1 className="text-2xl font-bold text-ink mb-2">{notice.title}</h1>
      <div className="text-sm text-muted mb-6 space-x-2">
        <span>By {notice.author_name ?? '—'}</span>
        <span>·</span>
        <span>{notice.department_name ?? 'College-wide'}</span>
        <span>·</span>
        <span>{formatDate(notice.published_at)}</span>
        {notice.expires_at && (
          <>
            <span>·</span>
            <span>Expires {formatDate(notice.expires_at, 'PP')}</span>
          </>
        )}
      </div>

      <article
        className="tiptap prose prose-slate max-w-none mb-8"
        dangerouslySetInnerHTML={{
          __html: DOMPurify.sanitize(notice.body, {
            ALLOWED_TAGS: ['p', 'br', 'ul', 'ol', 'li', 'strong', 'em', 'u', 'a', 'h1', 'h2', 'h3'],
            ALLOWED_ATTR: ['href', 'target', 'rel'],
          }),
        }}
      />

      {attachments.length > 0 && (
        <section className="mb-8">
          <h2 className="text-sm font-semibold text-muted uppercase tracking-wide mb-2">
            Attachments
          </h2>
          <ul className="space-y-2">
            {attachments.map((a) => (
              <li
                key={a.id}
                className="flex items-center justify-between gap-3 p-3 border border-line rounded-md bg-white"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{a.file_name}</div>
                  <div className="text-xs text-muted">{bytesToReadable(a.file_size)}</div>
                </div>
                <Button
                  variant="secondary"
                  onClick={() => onDownload(a.storage_path, a.file_name)}
                >
                  <Download className="size-4" /> Download
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="flex flex-wrap gap-3 sticky bottom-0 bg-bg/80 backdrop-blur md:static md:bg-transparent md:backdrop-blur-0 -mx-4 px-4 py-3 md:p-0 border-t md:border-0 border-line">
        <Button
          variant={bookmarked ? 'primary' : 'secondary'}
          onClick={() => {
            if (!user) return
            toggleBookmark.mutate(
              { noticeId: notice.id, userId: user.id, isBookmarked: bookmarked },
              { onSuccess: () => setBookmarked((v) => !v) },
            )
          }}
        >
          <Bookmark className="size-4" />
          {bookmarked ? 'Bookmarked' : 'Bookmark'}
        </Button>
        {notice.requires_ack && (
          <Button
            variant="primary"
            disabled={acknowledged}
            className={acknowledged ? 'bg-success hover:bg-success' : ''}
            onClick={() => {
              if (!user) return
              if (!window.confirm('Acknowledge this notice?')) return
              ack.mutate(
                { noticeId: notice.id, userId: user.id },
                {
                  onSuccess: () => {
                    setAcknowledged(true)
                    toast.success('Acknowledged')
                  },
                },
              )
            }}
          >
            <CheckCircle2 className="size-4" />
            {acknowledged ? 'Acknowledged' : 'I Acknowledge'}
          </Button>
        )}
      </div>
    </div>
  )
}
