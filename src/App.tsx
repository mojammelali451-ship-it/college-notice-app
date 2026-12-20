import { Component, useEffect, type ReactNode } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import { useAuthStore } from '@/store/authStore'

import { LoginPage } from '@/pages/auth/LoginPage'
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage'
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage'
import { ChangePasswordPage } from '@/pages/auth/ChangePasswordPage'

import { ProtectedRoute } from '@/components/layout/ProtectedRoute'
import { StudentLayout } from '@/components/layout/StudentLayout'
import { AdminLayout } from '@/components/layout/AdminLayout'

import { FeedPage } from '@/pages/student/FeedPage'
import { NoticeDetailPage } from '@/pages/student/NoticeDetailPage'
import { BookmarksPage } from '@/pages/student/BookmarksPage'
import { ProfilePage } from '@/pages/student/ProfilePage'

import { DeptDashboardPage } from '@/pages/dept-admin/DeptDashboardPage'
import { CreateNoticePage } from '@/pages/dept-admin/CreateNoticePage'
import { NoticeAnalyticsPage } from '@/pages/dept-admin/NoticeAnalyticsPage'

import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage'
import { UserManagementPage } from '@/pages/admin/UserManagementPage'
import { DepartmentManagementPage } from '@/pages/admin/DepartmentManagementPage'
import { CategoryManagementPage } from '@/pages/admin/CategoryManagementPage'

import { NotFoundPage } from '@/pages/NotFoundPage'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,
      refetchOnWindowFocus: true,
      retry: 1,
    },
  },
})

class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  render() {
    if (this.state.error)
      return (
        <div className="min-h-screen grid place-items-center px-4 text-center">
          <div>
            <h1 className="text-xl font-bold mb-2">Something went wrong</h1>
            <p className="text-sm text-muted mb-4">{this.state.error.message}</p>
            <button className="btn-primary" onClick={() => window.location.reload()}>
              Reload
            </button>
          </div>
        </div>
      )
    return this.props.children
  }
}

function HomeRedirect() {
  const profile = useAuthStore((s) => s.profile)
  if (!profile) return <Navigate to="/login" replace />
  const dest =
    profile.role === 'super_admin'
      ? '/admin/dashboard'
      : profile.role === 'dept_admin'
      ? '/dept/dashboard'
      : '/feed'
  return <Navigate to={dest} replace />
}

export default function App() {
  const hydrate = useAuthStore((s) => s.hydrate)
  useEffect(() => {
    void hydrate()
  }, [hydrate])

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<HomeRedirect />} />
            {/* Auth */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route
              path="/change-password"
              element={
                <ProtectedRoute>
                  <ChangePasswordPage />
                </ProtectedRoute>
              }
            />

            {/* Student */}
            <Route
              element={
                <ProtectedRoute roles={['student']}>
                  <StudentLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/feed" element={<FeedPage />} />
              <Route path="/notice/:id" element={<NoticeDetailPage />} />
              <Route path="/bookmarks" element={<BookmarksPage />} />
              <Route path="/profile" element={<ProfilePage />} />
            </Route>

            {/* Dept admin */}
            <Route
              element={
                <ProtectedRoute roles={['dept_admin']}>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/dept/dashboard" element={<DeptDashboardPage />} />
              <Route path="/dept/notices/create" element={<CreateNoticePage />} />
              <Route path="/dept/notices/:id/edit" element={<CreateNoticePage />} />
              <Route path="/dept/notices/:id/analytics" element={<NoticeAnalyticsPage />} />
            </Route>

            {/* Super admin */}
            <Route
              element={
                <ProtectedRoute roles={['super_admin']}>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
              <Route path="/admin/notices/create" element={<CreateNoticePage superAdmin />} />
              <Route path="/admin/notices/:id/edit" element={<CreateNoticePage superAdmin />} />
              <Route path="/admin/notices/:id/analytics" element={<NoticeAnalyticsPage />} />
              <Route path="/admin/users" element={<UserManagementPage />} />
              <Route path="/admin/departments" element={<DepartmentManagementPage />} />
              <Route path="/admin/categories" element={<CategoryManagementPage />} />
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
          <Toaster position="top-right" richColors closeButton />
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  )
}
