import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { Home, Bookmark, Bell, User, GraduationCap, LogOut } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { NotificationsPanel } from './NotificationsPanel'
import { useState } from 'react'
import { cn } from '@/lib/utils'

const navItems = [
  { to: '/feed', label: 'Feed', icon: Home },
  { to: '/bookmarks', label: 'Bookmarks', icon: Bookmark },
  { to: '/profile', label: 'Profile', icon: User },
]

export function StudentLayout() {
  const profile = useAuthStore((s) => s.profile)
  const signOut = useAuthStore((s) => s.signOut)
  const [notifOpen, setNotifOpen] = useState(false)
  const navigate = useNavigate()

  const handleSignOut = async () => {
    await signOut()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen flex">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex w-64 flex-col bg-white border-r border-line p-4 sticky top-0 h-screen">
        <div className="flex items-center gap-2 px-2 mb-6">
          <GraduationCap className="size-6 text-primary" />
          <span className="font-semibold">CollegeNotices</span>
        </div>
        <nav className="flex-1 space-y-1">
          {navItems.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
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
          <button
            onClick={() => setNotifOpen(true)}
            className="flex items-center gap-3 px-3 py-2 rounded-md text-sm text-ink hover:bg-bg w-full"
          >
            <Bell className="size-4" />
            Notifications
          </button>
        </nav>
        <div className="border-t border-line pt-3 mt-3 space-y-1">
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

      {/* Main */}
      <main className="flex-1 pb-20 md:pb-0">
        <header className="md:hidden sticky top-0 z-30 bg-white border-b border-line px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <GraduationCap className="size-5 text-primary" />
            <span className="font-semibold">CollegeNotices</span>
          </div>
          <button onClick={() => setNotifOpen(true)} aria-label="Notifications" className="p-2">
            <Bell className="size-5" />
          </button>
        </header>
        <Outlet />
      </main>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-line z-30">
        <div className="grid grid-cols-4">
          {navItems.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center py-2 text-xs gap-0.5',
                  isActive ? 'text-primary' : 'text-muted',
                )
              }
            >
              <n.icon className="size-5" />
              {n.label}
            </NavLink>
          ))}
          <button
            onClick={() => setNotifOpen(true)}
            className="flex flex-col items-center justify-center py-2 text-xs gap-0.5 text-muted"
          >
            <Bell className="size-5" />
            Alerts
          </button>
        </div>
      </nav>

      <NotificationsPanel open={notifOpen} onClose={() => setNotifOpen(false)} />
    </div>
  )
}
