import { Navigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import type { ReactNode } from 'react'
import type { Role } from '@/types'

interface Props {
  children: ReactNode
  roles?: Role[]
}

export function ProtectedRoute({ children, roles }: Props) {
  const { user, profile, loading } = useAuthStore()
  const location = useLocation()

  if (loading) {
    return (
      <div className="min-h-screen grid place-items-center">
        <div className="size-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  if (profile?.is_first_login && location.pathname !== '/change-password') {
    return <Navigate to="/change-password" replace />
  }

  if (roles && profile && !roles.includes(profile.role)) {
    const fallback =
      profile.role === 'super_admin'
        ? '/admin/dashboard'
        : profile.role === 'dept_admin'
        ? '/dept/dashboard'
        : '/feed'
    return <Navigate to={fallback} replace />
  }

  return <>{children}</>
}
