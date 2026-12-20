import { useAuthStore } from '@/store/authStore'

export function useAuth() {
  const { user, profile, session, loading, signOut } = useAuthStore()
  return { user, profile, session, loading, signOut, role: profile?.role }
}
