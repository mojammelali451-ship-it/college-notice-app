// Database types for the Supabase client, matching supabase/migrations.
// To regenerate from a live project, run: `npx supabase gen types typescript`
import type {
  Acknowledgment,
  AppNotification,
  Bookmark,
  Category,
  Department,
  Notice,
  NoticeAttachment,
  NoticeRead,
  NoticeTarget,
  NoticeWithStats,
  Profile,
  PushSubscription,
} from './index'

export type Json = string | number | boolean | null | { [k: string]: Json } | Json[]

// Interfaces have no implicit index signature, which supabase-js requires of rows.
type Row<T> = { [K in keyof T]: T[K] }

type Table<T, Required extends keyof T, Rels extends unknown[] = []> = {
  Row: Row<T>
  Insert: Partial<Row<T>> & Pick<Row<T>, Required>
  Update: Partial<Row<T>>
  Relationships: Rels
}

type Rel<Name extends string, Column extends string, Target extends string> = {
  foreignKeyName: Name
  columns: [Column]
  isOneToOne: false
  referencedRelation: Target
  referencedColumns: ['id']
}

export type Database = {
  public: {
    Tables: {
      departments: Table<Department, 'name'>
      categories: Table<Category, 'name' | 'color' | 'bg_color'>
      profiles: Table<
        Profile,
        'id' | 'email' | 'full_name' | 'role',
        [Rel<'profiles_department_id_fkey', 'department_id', 'departments'>]
      >
      notices: Table<
        Notice,
        'title' | 'body',
        [
          Rel<'notices_category_id_fkey', 'category_id', 'categories'>,
          Rel<'notices_created_by_fkey', 'created_by', 'profiles'>,
          Rel<'notices_department_id_fkey', 'department_id', 'departments'>,
        ]
      >
      notice_targets: Table<
        NoticeTarget,
        'notice_id' | 'target_type',
        [
          Rel<'notice_targets_notice_id_fkey', 'notice_id', 'notices'>,
          Rel<'notice_targets_department_id_fkey', 'department_id', 'departments'>,
        ]
      >
      notice_attachments: Table<
        NoticeAttachment,
        'notice_id' | 'file_name' | 'storage_path' | 'mime_type' | 'file_size',
        [Rel<'notice_attachments_notice_id_fkey', 'notice_id', 'notices'>]
      >
      notice_reads: Table<
        NoticeRead,
        'notice_id' | 'user_id',
        [
          Rel<'notice_reads_notice_id_fkey', 'notice_id', 'notices'>,
          Rel<'notice_reads_user_id_fkey', 'user_id', 'profiles'>,
        ]
      >
      acknowledgments: Table<
        Acknowledgment,
        'notice_id' | 'user_id',
        [
          Rel<'acknowledgments_notice_id_fkey', 'notice_id', 'notices'>,
          Rel<'acknowledgments_user_id_fkey', 'user_id', 'profiles'>,
        ]
      >
      bookmarks: Table<
        Bookmark,
        'notice_id' | 'user_id',
        [
          Rel<'bookmarks_notice_id_fkey', 'notice_id', 'notices'>,
          Rel<'bookmarks_user_id_fkey', 'user_id', 'profiles'>,
        ]
      >
      notifications: Table<
        AppNotification,
        'user_id' | 'type' | 'title',
        [
          Rel<'notifications_user_id_fkey', 'user_id', 'profiles'>,
          Rel<'notifications_notice_id_fkey', 'notice_id', 'notices'>,
        ]
      >
      push_subscriptions: Table<
        PushSubscription,
        'user_id' | 'endpoint' | 'p256dh' | 'auth',
        [Rel<'push_subscriptions_user_id_fkey', 'user_id', 'profiles'>]
      >
    }
    Views: {
      notices_with_stats: { Row: Row<NoticeWithStats>; Relationships: [] }
    }
    Functions: {
      get_student_feed: {
        Args: { p_user_id: string; p_limit?: number; p_offset?: number }
        Returns: Row<NoticeWithStats>[]
      }
      notice_target_audience_count: {
        Args: { p_notice_id: string }
        Returns: number
      }
    }
  }
}
