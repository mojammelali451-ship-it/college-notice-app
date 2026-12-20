import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase, ATTACHMENT_BUCKET } from '@/lib/supabase'
import type { NoticeWithStats, Profile } from '@/types'

/** Fetch the personalized feed for a student via RPC. */
export function useStudentFeed(userId: string | undefined, limit = 20) {
  return useQuery({
    queryKey: ['feed', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_student_feed', {
        p_user_id: userId!,
        p_limit: limit,
        p_offset: 0,
      })
      if (error) throw error
      return (data ?? []) as NoticeWithStats[]
    },
  })
}

export function useNotice(id: string | undefined) {
  return useQuery({
    queryKey: ['notice', id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('notices_with_stats')
        .select('*')
        .eq('id', id!)
        .single()
      if (error) throw error
      return data as NoticeWithStats
    },
  })
}

export function useAttachments(noticeId: string | undefined) {
  return useQuery({
    queryKey: ['attachments', noticeId],
    enabled: !!noticeId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('notice_attachments')
        .select('*')
        .eq('notice_id', noticeId!)
      if (error) throw error
      return data ?? []
    },
  })
}

export function useMarkRead() {
  return useMutation({
    mutationFn: async ({ noticeId, userId }: { noticeId: string; userId: string }) => {
      const { error } = await supabase
        .from('notice_reads')
        .upsert({ notice_id: noticeId, user_id: userId }, { onConflict: 'notice_id,user_id' })
      if (error) throw error
    },
  })
}

export function useToggleBookmark() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({
      noticeId,
      userId,
      isBookmarked,
    }: {
      noticeId: string
      userId: string
      isBookmarked: boolean
    }) => {
      if (isBookmarked) {
        await supabase.from('bookmarks').delete().eq('notice_id', noticeId).eq('user_id', userId)
      } else {
        await supabase.from('bookmarks').upsert({ notice_id: noticeId, user_id: userId })
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bookmarks'] })
    },
  })
}

export function useAcknowledge() {
  return useMutation({
    mutationFn: async ({ noticeId, userId }: { noticeId: string; userId: string }) => {
      const { error } = await supabase
        .from('acknowledgments')
        .upsert({ notice_id: noticeId, user_id: userId })
      if (error) throw error
    },
  })
}

/** Get a short-lived signed URL for an attachment. */
export async function getAttachmentUrl(path: string): Promise<string | null> {
  const { data, error } = await supabase.storage
    .from(ATTACHMENT_BUCKET)
    .createSignedUrl(path, 3600)
  if (error) return null
  return data.signedUrl
}

/** Used in admin user list join. */
export function useProfiles() {
  return useQuery({
    queryKey: ['profiles'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*, departments(name)')
        .order('created_at', { ascending: false })
      if (error) throw error
      return (data ?? []) as (Profile & { departments?: { name: string } })[]
    },
  })
}
