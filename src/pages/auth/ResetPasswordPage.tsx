import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { resetSchema } from '@/lib/validations'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { supabase } from '@/lib/supabase'
import type { z } from 'zod'

type FormValues = z.infer<typeof resetSchema>

export function ResetPasswordPage() {
  const navigate = useNavigate()
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(resetSchema) })

  const onSubmit = async ({ password }: FormValues) => {
    const { error } = await supabase.auth.updateUser({ password })
    if (error) return toast.error(error.message)
    toast.success('Password updated. Please sign in.')
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen grid place-items-center px-4">
      <div className="w-full max-w-sm card p-6 md:p-8">
        <h1 className="text-xl font-bold mb-6">Choose a new password</h1>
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
            Update password
          </Button>
        </form>
      </div>
    </div>
  )
}
