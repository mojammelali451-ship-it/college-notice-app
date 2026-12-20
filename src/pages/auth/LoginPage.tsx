import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, GraduationCap } from 'lucide-react'
import { toast } from 'sonner'
import { loginSchema } from '@/lib/validations'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/store/authStore'
import type { z } from 'zod'

type FormValues = z.infer<typeof loginSchema>

export function LoginPage() {
  const navigate = useNavigate()
  const refreshProfile = useAuthStore((s) => s.refreshProfile)
  const [showPwd, setShowPwd] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(loginSchema) })

  const onSubmit = async (values: FormValues) => {
    const { error } = await supabase.auth.signInWithPassword(values)
    if (error) return toast.error('Invalid email or password')
    await refreshProfile()
    const role = useAuthStore.getState().profile?.role
    const isFirst = useAuthStore.getState().profile?.is_first_login
    if (isFirst) return navigate('/change-password', { replace: true })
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
        <div className="flex items-center gap-2 mb-6">
          <GraduationCap className="size-7 text-primary" />
          <span className="text-lg font-semibold">CollegeNotices</span>
        </div>
        <h1 className="text-xl font-bold mb-1">Sign in</h1>
        <p className="text-sm text-muted mb-6">Use your college-issued email and password.</p>

        <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            error={errors.email?.message}
            {...register('email')}
          />
          <div className="relative">
            <Input
              label="Password"
              type={showPwd ? 'text' : 'password'}
              autoComplete="current-password"
              error={errors.password?.message}
              {...register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPwd((v) => !v)}
              aria-label={showPwd ? 'Hide password' : 'Show password'}
              className="absolute right-2 top-[34px] text-muted hover:text-ink p-1"
            >
              {showPwd ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          <div className="flex justify-end">
            <Link to="/forgot-password" className="text-xs text-primary hover:underline">
              Forgot password?
            </Link>
          </div>
          <Button type="submit" fullWidth loading={isSubmitting}>
            Sign in
          </Button>
        </form>
        <p className="text-xs text-center text-muted mt-6">Powered by CollegeNotices</p>
      </div>
    </div>
  )
}
