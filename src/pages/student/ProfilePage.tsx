import { useState } from 'react'
import { toast } from 'sonner'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useAuthStore } from '@/store/authStore'
import { supabase } from '@/lib/supabase'

export function ProfilePage() {
  const { profile, refreshProfile } = useAuthStore()
  const [name, setName] = useState(profile?.full_name ?? '')
  const [inApp, setInApp] = useState(profile?.notif_in_app ?? true)
  const [email, setEmail] = useState(profile?.notif_email ?? true)
  const [freq, setFreq] = useState(profile?.notif_email_frequency ?? 'immediate')
  const [push, setPush] = useState(profile?.notif_push ?? false)
  const [pwd, setPwd] = useState('')
  const [confirmPwd, setConfirmPwd] = useState('')

  const save = async () => {
    if (!profile) return
    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: name,
        notif_in_app: inApp,
        notif_email: email,
        notif_email_frequency: freq,
        notif_push: push,
      })
      .eq('id', profile.id)
    if (error) return toast.error(error.message)
    await refreshProfile()
    toast.success('Preferences saved')
  }

  const changePwd = async () => {
    if (pwd !== confirmPwd) return toast.error('Passwords do not match')
    if (pwd.length < 8) return toast.error('Min 8 characters')
    const { error } = await supabase.auth.updateUser({ password: pwd })
    if (error) return toast.error(error.message)
    setPwd('')
    setConfirmPwd('')
    toast.success('Password updated')
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
      <h1 className="text-xl font-bold">Profile</h1>

      <Card>
        <h2 className="text-sm font-semibold text-muted uppercase tracking-wide mb-3">Account</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
          <Input label="Display name" value={name} onChange={(e) => setName(e.target.value)} />
          <Input label="Email" value={profile?.email ?? ''} disabled />
          <Input label="Department" value={profile?.department_id ? '—' : '—'} disabled />
          <Input
            label="Year"
            value={profile?.year ? `Year ${profile.year}` : '—'}
            disabled
          />
        </div>
        <Button onClick={save}>Save</Button>
      </Card>

      <Card>
        <h2 className="text-sm font-semibold text-muted uppercase tracking-wide mb-3">
          Notifications
        </h2>
        <Toggle label="In-app notifications" checked={inApp} onChange={setInApp} />
        <Toggle label="Email notifications" checked={email} onChange={setEmail} />
        {email && (
          <div className="ml-6 mt-2 space-y-1 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="freq"
                checked={freq === 'immediate'}
                onChange={() => setFreq('immediate')}
              />
              Immediate
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="freq"
                checked={freq === 'daily'}
                onChange={() => setFreq('daily')}
              />
              Daily digest
            </label>
          </div>
        )}
        <Toggle
          label="Browser push notifications"
          checked={push}
          onChange={async (v) => {
            if (v && 'Notification' in window) {
              const perm = await Notification.requestPermission()
              if (perm !== 'granted') {
                toast.error('Push permission denied')
                return setPush(false)
              }
            }
            setPush(v)
          }}
        />
        <div className="mt-4">
          <Button onClick={save}>Save preferences</Button>
        </div>
      </Card>

      <Card>
        <h2 className="text-sm font-semibold text-muted uppercase tracking-wide mb-3">
          Change password
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
          <Input
            type="password"
            label="New password"
            value={pwd}
            onChange={(e) => setPwd(e.target.value)}
          />
          <Input
            type="password"
            label="Confirm password"
            value={confirmPwd}
            onChange={(e) => setConfirmPwd(e.target.value)}
          />
        </div>
        <Button onClick={changePwd}>Update password</Button>
      </Card>
    </div>
  )
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <label className="flex items-center justify-between py-2 cursor-pointer">
      <span className="text-sm">{label}</span>
      <span
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
          checked ? 'bg-primary' : 'bg-line'
        }`}
        role="switch"
        aria-checked={checked}
      >
        <span
          className={`inline-block size-4 transform rounded-full bg-white transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </span>
    </label>
  )
}
