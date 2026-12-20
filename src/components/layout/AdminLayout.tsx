import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Megaphone,
  Users,
  Building2,
  Tag,
  Settings2,
  LogOut,
  Menu,
} from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { useState } from 'react'
import { cn } from '@/lib/utils'

export function AdminLayout() {
  const profile = useAuthStore((s) => s.profile)
  const signOut = useAuthStore((s) => s.signOut)
  const navigate = useNavigate()
  const [navOpen, setNavOpen] = useState(false)
  const isSuper = profile?.role === 'super_admin'
  const root = isSuper ? '/admin' : '/dept'

  const links = isSuper
    ? [
        { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { to: '/admin/notices/create', label: 'New notice', icon: Megaphone },
        { to: '/admin/users', label: 'Users', icon: Users },
        { to: '/admin/departments', label: 'Departments', icon: Building2 },
        { to: '/admin/categories', label: 'Categories', icon: Tag },
      ]
    : [
        { to: '/dept/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { to: '/dept/notices/create', label: 'New notice', icon: Megaphone },
      ]

  const handleSignOut = async () => {
    await signOut()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen flex">
      <aside
        className={cn(
          'fixed md:sticky top-0 z-40 h-screen w-64 bg-white border-r border-line p-4 flex flex-col transition-transform',
          navOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0',
        )}
      >
        <div className="flex items-center gap-2 px-2 mb-6">
          <Settings2 className="size-6 text-primary" />
          <span className="font-semibold">{isSuper ? 'Admin Panel' : 'Department'}</span>
        </div>
        <nav className="flex-1 space-y-1">
          {links.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              onClick={() => setNavOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 px-3 py-2 rounded-md text-sm',
                  isActive ? 'bg-primary-50 text-primary font-medium' : 'text-ink hover:bg-bg',
                )
              }
            >
              <n.icon className="size-4" />
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-line pt-3 space-y-1">
          <div className="px-3 py-2 text-sm">
            <div className="font-medium truncate">{profile?.full_name}</div>
            <div className="text-xs text-muted truncate">{profile?.email}</div>
          </div>
          <button
            onClick={handleSignOut}
            className="flex items-center gap-3 px-3 py-2 rounded-md text-sm w-full text-ink hover:bg-bg"
          >
            <LogOut className="size-4" /> Sign out
          </button>
        </div>
      </aside>

      {navOpen && (
        <div className="md:hidden fixed inset-0 z-30 bg-black/40" onClick={() => setNavOpen(false)} />
      )}

      <main className="flex-1">
        <header className="md:hidden sticky top-0 z-20 bg-white border-b border-line px-4 h-14 flex items-center justify-between">
          <button onClick={() => setNavOpen(true)} aria-label="Open menu" className="p-2">
            <Menu className="size-5" />
          </button>
          <span className="font-semibold">{root === '/admin' ? 'Admin' : 'Department'}</span>
          <span className="size-5" />
        </header>
        <Outlet />
      </main>
    </div>
  )
}
