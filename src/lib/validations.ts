import { z } from 'zod'

export const loginSchema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
})

export const forgotSchema = z.object({
  email: z.string().email('Enter a valid email'),
})

export const passwordPolicy = z
  .string()
  .min(8, 'At least 8 characters')
  .regex(/[A-Z]/, 'At least 1 uppercase letter')
  .regex(/[0-9]/, 'At least 1 number')

export const resetSchema = z
  .object({
    password: passwordPolicy,
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, {
    message: 'Passwords do not match',
    path: ['confirm'],
  })

export const noticeSchema = z.object({
  title: z.string().min(1, 'Title is required').max(150, 'Max 150 characters'),
  category_id: z.string().uuid('Pick a category'),
  body: z.string().min(1, 'Body is required'),
  target_type: z.enum(['my_department', 'specific_years', 'all', 'departments', 'faculty']),
  target_years: z.array(z.number().int().min(1).max(4)).optional(),
  target_departments: z.array(z.string().uuid()).optional(),
  publish_mode: z.enum(['now', 'schedule']),
  publish_at: z.string().optional(),
  expires_at: z.string().optional(),
  is_pinned: z.boolean().optional(),
  requires_ack: z.boolean().optional(),
})

export type NoticeFormValues = z.infer<typeof noticeSchema>

export const userSchema = z.object({
  full_name: z.string().min(1),
  email: z.string().email(),
  role: z.enum(['student', 'dept_admin', 'super_admin']),
  department_id: z.string().uuid().optional(),
  year: z.number().int().min(1).max(4).optional(),
})

export const departmentSchema = z.object({
  name: z.string().min(1).max(80),
})

export const categorySchema = z.object({
  name: z.string().min(1).max(40),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  bg_color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
})
