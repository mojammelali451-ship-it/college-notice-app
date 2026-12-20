export type Role = 'super_admin' | 'dept_admin' | 'student'

export interface Department {
  id: string
  name: string
  created_at: string
  updated_at: string
}

export interface Category {
  id: string
  name: string
  color: string
  bg_color: string
  created_at: string
}

export interface Profile {
  id: string
  email: string
  full_name: string
  role: Role
  department_id: string | null
  year: 1 | 2 | 3 | 4 | null
  is_first_login: boolean
  is_active: boolean
  notif_in_app: boolean
  notif_email: boolean
  notif_email_frequency: 'immediate' | 'daily'
  notif_push: boolean
  created_at: string
  updated_at: string
}

export type NoticeStatus = 'draft' | 'published' | 'scheduled' | 'archived'

export interface Notice {
  id: string
  title: string
  body: string
  category_id: string | null
  created_by: string | null
  department_id: string | null
  status: NoticeStatus
  is_pinned: boolean
  requires_ack: boolean
  publish_at: string | null
  expires_at: string | null
  published_at: string | null
  created_at: string
  updated_at: string
}

export interface NoticeWithStats extends Notice {
  category_name: string | null
  category_color: string | null
  category_bg_color: string | null
  author_name: string | null
  department_name: string | null
  read_count: number
  ack_count: number
  attachment_count: number
}

export type TargetType = 'all' | 'department' | 'year' | 'faculty'

export interface NoticeTarget {
  id: string
  notice_id: string
  target_type: TargetType
  department_id: string | null
  year: 1 | 2 | 3 | 4 | null
}

export interface NoticeAttachment {
  id: string
  notice_id: string
  file_name: string
  storage_path: string
  mime_type: string
  file_size: number
  created_at: string
}

export interface NoticeRead {
  notice_id: string
  user_id: string
  read_at: string
}

export interface Acknowledgment {
  notice_id: string
  user_id: string
  acknowledged_at: string
}

export interface Bookmark {
  notice_id: string
  user_id: string
  created_at: string
}

export type NotificationType = 'new_notice' | 'ack_reminder' | 'system'

export interface AppNotification {
  id: string
  user_id: string
  notice_id: string | null
  type: NotificationType
  title: string
  body: string | null
  is_read: boolean
  created_at: string
}

export interface PushSubscription {
  id: string
  user_id: string
  endpoint: string
  p256dh: string
  auth: string
  created_at: string
}
