import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { resetSchema } from '@/lib/validations'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import type { z } from 'zod'

type FormValues = z.infer<typeof resetSchema>

export function ChangePasswordPage() {
  const navigate = useNavigate()
  const { user, refreshProfile } = useAuthStore()
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(resetSchema) })

  const onSubmit = async ({ password }: FormValues) => {
    if (!user) return
    const { error } = await supabase.auth.updateUser({ password })
    if (error) return toast.error(error.message)
    const { error: pErr } = await supabase
      .from('profiles')
      .update({ is_first_login: false })
      .eq('id', user.id)
    if (pErr) return toast.error(pErr.message)
    await refreshProfile()
    const role = useAuthStore.getState().profile?.role
    toast.success('Welcome — password set.')
    navigate(
      role === 'super_admin'
        ? '/admin/dashboard'
        : role === 'dept_admin'
        ? '/dept/dashboard'
        : '/feed',
      { replace: true },
    )
  }

  return (
    <div className="min-h-screen grid place-items-center px-4">
      <div className="w-full max-w-sm card p-6 md:p-8">
        <h1 className="text-xl font-bold mb-1">Welcome</h1>
        <p className="text-sm text-muted mb-6">Please set a new password to continue.</p>
        <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
          <Input
            type="password"
            label="New password"
            autoComplete="new-password"
            error={errors.password?.message}
            {...register('password')}
          />
          <Input
            type="password"
            label="Confirm password"
            autoComplete="new-password"
            error={errors.confirm?.message}
            {...register('confirm')}
          />
          <Button type="submit" fullWidth loading={isSubmitting}>
            Set password
          </Button>
        </form>
      </div>
    </div>
  )
}
