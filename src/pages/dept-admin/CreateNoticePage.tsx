import { useEffect, useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import { noticeSchema, type NoticeFormValues } from '@/lib/validations'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Button } from '@/components/ui/Button'
import { TiptapEditor } from '@/components/shared/TiptapEditor'
import { FileUpload } from '@/components/shared/FileUpload'
import type { Database } from '@/types/database'
import { supabase, ATTACHMENT_BUCKET } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import type { Category, Department } from '@/types'

interface Props {
  superAdmin?: boolean
}

export function CreateNoticePage({ superAdmin }: Props) {
  const { id } = useParams()
  const isEdit = !!id
  const navigate = useNavigate()
  const { user, profile } = useAuthStore()
  const [files, setFiles] = useState<File[]>([])

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await supabase.from('categories').select('*')).data as Category[],
  })
  const { data: departments = [] } = useQuery({
    queryKey: ['departments'],
    queryFn: async () => (await supabase.from('departments').select('*')).data as Department[],
  })

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    formState: { errors },
    reset,
  } = useForm<NoticeFormValues>({
    resolver: zodResolver(noticeSchema),
    defaultValues: {
      title: '',
      body: '',
      category_id: '',
      target_type: superAdmin ? 'all' : 'my_department',
      target_years: [],
      target_departments: [],
      publish_mode: 'now',
      is_pinned: false,
      requires_ack: false,
    },
  })

  // Edit-mode prefill
  useEffect(() => {
    if (!isEdit || !id) return
    supabase
      .from('notices')
      .select('*')
      .eq('id', id)
      .single()
      .then(({ data }) => {
        if (!data) return
        reset({
          title: data.title,
          body: data.body,
          category_id: data.category_id ?? '',
          target_type: data.department_id ? 'my_department' : 'all',
          target_years: [],
          target_departments: [],
          publish_mode: data.status === 'scheduled' ? 'schedule' : 'now',
          publish_at: data.publish_at ?? undefined,
          expires_at: data.expires_at ?? undefined,
          is_pinned: data.is_pinned,
          requires_ack: data.requires_ack,
        })
      })
  }, [isEdit, id, reset])

  const target_type = watch('target_type')
  const publish_mode = watch('publish_mode')
  const target_years = watch('target_years') ?? []
  const target_departments = watch('target_departments') ?? []

  const onSubmit = async (values: NoticeFormValues, status: 'draft' | 'published' | 'scheduled') => {
    if (!user || !profile) return

    const department_id =
      values.target_type === 'my_department' || values.target_type === 'specific_years'
        ? profile.department_id
        : null

    const noticePayload = {
      title: values.title,
      body: values.body,
      category_id: values.category_id,
      created_by: user.id,
      department_id,
      status,
      is_pinned: !!values.is_pinned,
      requires_ack: !!values.requires_ack,
      publish_at: values.publish_mode === 'schedule' ? values.publish_at : null,
      published_at: status === 'published' ? new Date().toISOString() : null,
      expires_at: values.expires_at || null,
    }

    let noticeId = id
    if (isEdit && id) {
      const { error } = await supabase.from('notices').update(noticePayload).eq('id', id)
      if (error) return toast.error(error.message)
    } else {
      const { data, error } = await supabase
        .from('notices')
        .insert(noticePayload)
        .select('id')
        .single()
      if (error) return toast.error(error.message)
      noticeId = data!.id as string
    }

    // Targets — replace any existing
    if (noticeId) {
      await supabase.from('notice_targets').delete().eq('notice_id', noticeId)
      const targets: Database['public']['Tables']['notice_targets']['Insert'][] = []
      if (values.target_type === 'all')
        targets.push({ notice_id: noticeId, target_type: 'all' })
      if (values.target_type === 'faculty')
        targets.push({ notice_id: noticeId, target_type: 'faculty' })
      if (values.target_type === 'my_department')
        targets.push({
          notice_id: noticeId,
          target_type: 'department',
          department_id: profile.department_id,
        })
      if (values.target_type === 'departments')
        for (const d of target_departments)
          targets.push({ notice_id: noticeId, target_type: 'department', department_id: d })
      if (values.target_type === 'specific_years')
        for (const y of target_years)
          targets.push({
            notice_id: noticeId,
            target_type: 'year',
            department_id: profile.department_id,
            year: y as 1 | 2 | 3 | 4,
          })
      if (targets.length) await supabase.from('notice_targets').insert(targets)
    }

    // Upload attachments
    if (noticeId && files.length) {
      for (const f of files) {
        const path = `${noticeId}/${crypto.randomUUID()}-${f.name}`
        const up = await supabase.storage.from(ATTACHMENT_BUCKET).upload(path, f)
        if (up.error) {
          toast.error(`Upload failed: ${f.name}`)
          continue
        }
        await supabase.from('notice_attachments').insert({
          notice_id: noticeId,
          file_name: f.name,
          storage_path: path,
          mime_type: f.type,
          file_size: f.size,
        })
      }
    }

    toast.success(status === 'draft' ? 'Saved as draft' : 'Notice published')
    navigate(superAdmin ? '/admin/dashboard' : '/dept/dashboard')
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <h1 className="text-xl font-bold mb-6">{isEdit ? 'Edit notice' : 'Create notice'}</h1>
      <form
        className="space-y-5"
        onSubmit={handleSubmit((v) =>
          onSubmit(v, v.publish_mode === 'schedule' ? 'scheduled' : 'published'),
        )}
      >
        <Input
          label={`Title (${watch('title')?.length ?? 0}/150)`}
          maxLength={150}
          error={errors.title?.message}
          {...register('title')}
        />

        <Select label="Category" error={errors.category_id?.message} {...register('category_id')}>
          <option value="">Select a category…</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>

        <div>
          <label className="label">Body</label>
          <Controller
            control={control}
            name="body"
            render={({ field }) => <TiptapEditor value={field.value} onChange={field.onChange} />}
          />
          {errors.body && <p className="text-xs text-danger mt-1">{errors.body.message}</p>}
        </div>

        <fieldset>
          <legend className="label">Target audience</legend>
          {superAdmin && (
            <Radio
              label="All students"
              checked={target_type === 'all'}
              onChange={() => setValue('target_type', 'all')}
            />
          )}
          {superAdmin && (
            <Radio
              label="All faculty"
              checked={target_type === 'faculty'}
              onChange={() => setValue('target_type', 'faculty')}
            />
          )}
          {superAdmin && (
            <Radio
              label="Specific departments"
              checked={target_type === 'departments'}
              onChange={() => setValue('target_type', 'departments')}
            />
          )}
          {!superAdmin && (
            <Radio
              label="My department"
              checked={target_type === 'my_department'}
              onChange={() => setValue('target_type', 'my_department')}
            />
          )}
          <Radio
            label="Specific year(s)"
            checked={target_type === 'specific_years'}
            onChange={() => setValue('target_type', 'specific_years')}
          />

          {target_type === 'specific_years' && (
            <div className="flex flex-wrap gap-3 ml-6 mt-2">
              {[1, 2, 3, 4].map((y) => (
                <label key={y} className="text-sm flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={target_years.includes(y)}
                    onChange={(e) => {
                      const next = e.target.checked
                        ? [...target_years, y]
                        : target_years.filter((v) => v !== y)
                      setValue('target_years', next)
                    }}
                  />
                  {y === 4 ? 'Final' : `${y}${y === 1 ? 'st' : y === 2 ? 'nd' : 'rd'}`} Year
                </label>
              ))}
            </div>
          )}
          {target_type === 'departments' && (
            <div className="flex flex-wrap gap-3 ml-6 mt-2">
              {departments.map((d) => (
                <label key={d.id} className="text-sm flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={target_departments.includes(d.id)}
                    onChange={(e) => {
                      const next = e.target.checked
                        ? [...target_departments, d.id]
                        : target_departments.filter((v) => v !== d.id)
                      setValue('target_departments', next)
                    }}
                  />
                  {d.name}
                </label>
              ))}
            </div>
          )}
        </fieldset>

        <div>
          <label className="label">Attachments</label>
          <FileUpload files={files} onChange={setFiles} />
        </div>

        <fieldset>
          <legend className="label">Publish</legend>
          <Radio
            label="Publish now"
            checked={publish_mode === 'now'}
            onChange={() => setValue('publish_mode', 'now')}
          />
          <Radio
            label="Schedule for later"
            checked={publish_mode === 'schedule'}
            onChange={() => setValue('publish_mode', 'schedule')}
          />
          {publish_mode === 'schedule' && (
            <div className="ml-6 mt-2">
              <Input type="datetime-local" {...register('publish_at')} />
            </div>
          )}
        </fieldset>

        <div>
          <label className="label">Expires (optional)</label>
          <Input type="date" {...register('expires_at')} />
        </div>

        <div className="space-y-2">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" {...register('is_pinned')} />
            Pin this notice
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" {...register('requires_ack')} />
            Requires acknowledgment from students
          </label>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() => navigate(-1)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={handleSubmit((v) => onSubmit(v, 'draft'))}
          >
            Save as draft
          </Button>
          <Button type="submit">
            {publish_mode === 'schedule' ? 'Schedule' : 'Publish'} →
          </Button>
        </div>
      </form>
    </div>
  )
}

function Radio({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: () => void
}) {
  return (
    <label className="flex items-center gap-2 text-sm py-1 cursor-pointer">
      <input type="radio" checked={checked} onChange={onChange} />
      {label}
    </label>
  )
}
