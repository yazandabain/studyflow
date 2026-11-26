import { useEffect, useMemo, useState } from 'react'
import { CheckCircle2, Flame, LogOut, Timer } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from '@/components/ui/toaster'
import { useAuth } from '@/contexts/auth-context'
import { useStreak } from '@/hooks/use-pomodoros'
import { api } from '@/lib/api'
import { cn } from '@/lib/utils'
import type { User } from '@/types'

const TIMEZONES = [
  'Europe/Budapest',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Europe/Madrid',
  'America/New_York',
  'America/Chicago',
  'America/Los_Angeles',
  'America/Toronto',
  'Asia/Tokyo',
  'Asia/Shanghai',
  'Asia/Kolkata',
  'Australia/Sydney',
  'UTC',
] as const

function tzOffsetLabel(tz: string): string {
  try {
    const parts = new Intl.DateTimeFormat(undefined, {
      timeZone: tz,
      timeZoneName: 'shortOffset',
    }).formatToParts(new Date())
    return parts.find((p) => p.type === 'timeZoneName')?.value ?? ''
  } catch {
    return ''
  }
}

function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('')
}

interface FieldErrors {
  name?: string[]
  daily_pomodoro_goal?: string[]
  timezone?: string[]
}

interface SectionProps {
  title: string
  description?: string
  saved: boolean
  saving: boolean
  dirty: boolean
  onSave: () => void
  saveLabel?: string
  children: React.ReactNode
}

function Section({
  title,
  description,
  saved,
  saving,
  dirty,
  onSave,
  saveLabel = 'Save changes',
  children,
}: SectionProps) {
  return (
    <section className="overflow-hidden rounded-xl border border-border-default bg-bg-surface shadow-sm">
      <header className="border-b border-border-default bg-bg-subtle px-6 py-4">
        <h3 className="text-[14px] font-bold text-text-primary">{title}</h3>
        {description ? <p className="mt-1 text-[12px] text-text-secondary">{description}</p> : null}
      </header>
      <div className="px-6 py-5">{children}</div>
      <footer className="flex items-center justify-between border-t border-border-default bg-bg-subtle px-6 py-3">
        {saved ? (
          <span className="flex items-center gap-1.5 text-[12px] font-semibold text-success-text">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Changes saved
          </span>
        ) : (
          <span />
        )}
        <Button size="sm" onClick={onSave} disabled={!dirty || saving}>
          {saving ? 'Saving…' : saveLabel}
        </Button>
      </footer>
    </section>
  )
}

export default function SettingsPage() {
  const { user, logout, setUser } = useAuth()
  const { data: streak } = useStreak()

  const [name, setName] = useState(user?.name ?? '')
  const [goalText, setGoalText] = useState(String(user?.daily_pomodoro_goal ?? 120))
  const [timezone, setTimezone] = useState(user?.timezone ?? 'UTC')

  const [profileSaving, setProfileSaving] = useState(false)
  const [profileSaved, setProfileSaved] = useState(false)
  const [profileErrors, setProfileErrors] = useState<FieldErrors>({})

  const [prefsSaving, setPrefsSaving] = useState(false)
  const [prefsSaved, setPrefsSaved] = useState(false)
  const [prefsErrors, setPrefsErrors] = useState<FieldErrors>({})

  const [logoutOpen, setLogoutOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  const [timerMinutes, setTimerMinutes] = useState(() => {
    const stored = localStorage.getItem('studyflow.timer_minutes')
    const n = Number(stored)
    return Number.isFinite(n) && n >= 1 && n <= 120 ? n : 25
  })
  const [timerSaved, setTimerSaved] = useState(false)
  const timerValid = Number.isInteger(timerMinutes) && timerMinutes >= 1 && timerMinutes <= 120

  useEffect(() => {
    if (!user) return
    setName((prev) => (prev === '' ? user.name : prev))
    if (user.daily_pomodoro_goal && goalText === '120' && user.daily_pomodoro_goal !== 120) {
      setGoalText(String(user.daily_pomodoro_goal))
    }
    if (user.timezone && timezone === 'UTC' && user.timezone !== 'UTC') {
      setTimezone(user.timezone)
    }
  }, [user?.id])

  const profileDirty = user ? name.trim() !== user.name : false
  const goalNumber = Number(goalText)
  const goalValid = Number.isInteger(goalNumber) && goalNumber >= 1 && goalNumber <= 1440
  const prefsDirty = user
    ? (goalValid && goalNumber !== user.daily_pomodoro_goal) || timezone !== user.timezone
    : false

  const memberSinceText = useMemo(() => {
    const u = user as (User & { created_at?: string }) | null
    if (!u?.created_at) return null
    const d = new Date(u.created_at)
    if (Number.isNaN(d.getTime())) return null
    return d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
  }, [user])

  async function patchUser(payload: Record<string, unknown>): Promise<User> {
    const { data } = await api.patch<User>('/user', payload)
    return data
  }

  async function handleSaveProfile() {
    if (!profileDirty) return
    setProfileSaving(true)
    setProfileErrors({})
    try {
      const updated = await patchUser({ name: name.trim() })
      setUser(updated)
      setProfileSaved(true)
      toast.success('Profile updated')
      setTimeout(() => setProfileSaved(false), 2500)
    } catch (err) {
      const errors = extractErrors(err)
      if (errors) {
        setProfileErrors(errors)
      } else {
        toast.error('Could not update profile')
      }
    } finally {
      setProfileSaving(false)
    }
  }

  async function handleSavePrefs() {
    if (!prefsDirty || !goalValid) return
    setPrefsSaving(true)
    setPrefsErrors({})
    try {
      const updated = await patchUser({
        daily_pomodoro_goal: goalNumber,
        timezone,
      })
      setUser(updated)
      setPrefsSaved(true)
      toast.success('Preferences saved')
      setTimeout(() => setPrefsSaved(false), 2500)
    } catch (err) {
      const errors = extractErrors(err)
      if (errors) {
        setPrefsErrors(errors)
      } else {
        toast.error('Could not save preferences')
      }
    } finally {
      setPrefsSaving(false)
    }
  }

  async function handleLogout() {
    setLoggingOut(true)
    try {
      await logout()
      toast.success('Logged out')
    } finally {
      setLoggingOut(false)
      setLogoutOpen(false)
    }
  }

  if (!user) {
    return <div className="text-text-secondary">Loading settings…</div>
  }

  return (
    <div className="max-w-[680px] space-y-5">
      <div>
        <h2 className="text-[18px] font-extrabold tracking-tight text-text-primary">Settings</h2>
        <p className="mt-1 text-[13px] text-text-secondary">
          Manage your profile, preferences, and account.
        </p>
      </div>

      <Section
        title="Profile"
        description="Update your display name. Email cannot be changed."
        saved={profileSaved}
        saving={profileSaving}
        dirty={profileDirty && name.trim().length > 0}
        onSave={handleSaveProfile}
      >
        <div className="mb-5 flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-600 text-[18px] font-bold text-white">
            {initials(user.name)}
          </div>
          <div>
            <div className="text-[15px] font-bold text-text-primary">{user.name}</div>
            <div className="text-[12px] text-text-tertiary">
              {memberSinceText ? `Member since ${memberSinceText}` : user.email}
            </div>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-[12px] font-semibold text-text-secondary">
              Full name
            </label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={255}
              aria-invalid={Boolean(profileErrors.name)}
            />
            {profileErrors.name?.[0] ? (
              <p className="mt-1 text-[11px] text-danger-text">{profileErrors.name[0]}</p>
            ) : null}
          </div>
          <div>
            <label className="mb-1.5 block text-[12px] font-semibold text-text-secondary">
              Email address
            </label>
            <Input value={user.email} disabled readOnly />
            <p className="mt-1 text-[11px] text-text-tertiary">Email cannot be changed.</p>
          </div>
        </div>
      </Section>

      <Section
        title="Preferences"
        description="Customise your daily Pomodoro goal and timezone."
        saved={prefsSaved}
        saving={prefsSaving}
        dirty={prefsDirty && goalValid}
        onSave={handleSavePrefs}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-[12px] font-semibold text-text-secondary">
              Daily Pomodoro goal
            </label>
            <div className="relative">
              <Input
                type="number"
                min={1}
                max={1440}
                value={goalText}
                onChange={(e) => setGoalText(e.target.value)}
                className="pr-10"
                aria-invalid={!goalValid || Boolean(prefsErrors.daily_pomodoro_goal)}
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[12px] text-text-tertiary">
                min
              </span>
            </div>
            <p
              className={cn(
                'mt-1 text-[11px]',
                !goalValid || prefsErrors.daily_pomodoro_goal
                  ? 'text-danger-text'
                  : 'text-text-tertiary',
              )}
            >
              {prefsErrors.daily_pomodoro_goal?.[0] ??
                (!goalValid
                  ? 'Goal must be an integer between 1 and 1440 minutes.'
                  : 'How many minutes of focus time count as a successful day.')}
            </p>
          </div>
          <div>
            <label className="mb-1.5 block text-[12px] font-semibold text-text-secondary">
              Timezone
            </label>
            <Select value={timezone} onValueChange={setTimezone}>
              <SelectTrigger aria-invalid={Boolean(prefsErrors.timezone)}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="max-h-[260px]">
                {TIMEZONES.map((tz) => (
                  <SelectItem key={tz} value={tz}>
                    {tz}
                    <span className="ml-2 text-text-tertiary">({tzOffsetLabel(tz)})</span>
                  </SelectItem>
                ))}
                {!TIMEZONES.includes(timezone as (typeof TIMEZONES)[number]) ? (
                  <SelectItem value={timezone}>{timezone}</SelectItem>
                ) : null}
              </SelectContent>
            </Select>
            <p
              className={cn(
                'mt-1 text-[11px]',
                prefsErrors.timezone ? 'text-danger-text' : 'text-text-tertiary',
              )}
            >
              {prefsErrors.timezone?.[0] ??
                'Used for Today / This Week smart lists and streak calculation.'}
            </p>
          </div>
        </div>
        {streak ? (
          <div className="mt-4 rounded-lg border border-border-default bg-bg-subtle p-3">
            <div className="mb-2 flex items-center gap-2">
              <Flame className={cn('h-4 w-4', (streak.current_streak ?? 0) > 0 ? 'text-warning-text' : 'text-text-tertiary')} />
              <span className="text-[12px] font-semibold text-text-primary">
                {streak.current_streak ?? 0} day streak
              </span>
              <span className="ml-auto text-[11px] text-text-tertiary">
                Today: {streak.today_minutes ?? 0} / {streak.goal_minutes ?? 0} min
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-bg-surface">
              <div
                className="h-full rounded-full bg-primary-600 transition-all"
                style={{ width: `${streak.goal_minutes ? Math.min(100, ((streak.today_minutes ?? 0) / streak.goal_minutes) * 100) : 0}%` }}
              />
            </div>
          </div>
        ) : null}
        <div className="mt-4 flex items-start gap-2.5 rounded-md border border-primary-100 bg-primary-50 px-3 py-2.5">
          <Timer className="mt-[2px] h-3.5 w-3.5 shrink-0 text-primary-600" />
          <p className="text-[12px] text-primary-700">
            Goal of <strong>{goalValid ? goalNumber : user.daily_pomodoro_goal}</strong> minutes per
            day applies to streak tracking and the Today's Focus card on the dashboard.
          </p>
        </div>
      </Section>

      <section className="overflow-hidden rounded-xl border border-border-default bg-bg-surface shadow-sm">
        <header className="border-b border-border-default bg-bg-subtle px-6 py-4">
          <h3 className="text-[14px] font-bold text-text-primary">Timer</h3>
          <p className="mt-1 text-[12px] text-text-secondary">Configure your Pomodoro focus session length.</p>
        </header>
        <div className="px-6 py-5">
          <div className="max-w-[220px]">
            <label className="mb-1.5 block text-[12px] font-semibold text-text-secondary">
              Focus duration
            </label>
            <div className="relative">
              <Input
                type="number"
                min={1}
                max={120}
                value={timerMinutes}
                onChange={(e) => setTimerMinutes(Number(e.target.value))}
                className="pr-10"
                aria-invalid={!timerValid}
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[12px] text-text-tertiary">
                min
              </span>
            </div>
            <p className="mt-1 text-[11px] text-text-tertiary">Between 1 and 120 minutes.</p>
          </div>
        </div>
        <footer className="flex items-center justify-between border-t border-border-default bg-bg-subtle px-6 py-3">
          {timerSaved ? (
            <span className="flex items-center gap-1.5 text-[12px] font-semibold text-success-text">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Saved
            </span>
          ) : <span />}
          <Button
            size="sm"
            disabled={!timerValid}
            onClick={() => {
              localStorage.setItem('studyflow.timer_minutes', String(timerMinutes))
              setTimerSaved(true)
              setTimeout(() => setTimerSaved(false), 2500)
            }}
          >
            Save changes
          </Button>
        </footer>
      </section>

      <section className="overflow-hidden rounded-xl border border-danger-border bg-bg-surface shadow-sm">
        <header className="border-b border-danger-border bg-danger-bg px-6 py-4">
          <h3 className="text-[14px] font-bold text-danger-text">Account</h3>
          <p className="mt-1 text-[12px] text-danger-text/80">
            Sign out of this device. Your token will be revoked server-side.
          </p>
        </header>
        <div className="px-6 py-5">
          <div className="flex items-center justify-between gap-4 rounded-md border border-border-default bg-bg-subtle px-4 py-3">
            <div>
              <div className="text-[13px] font-semibold text-text-primary">Log out</div>
              <div className="text-[12px] text-text-secondary">
                End your current session and revoke the active Bearer token.
              </div>
            </div>
            <Button variant="secondary" size="sm" onClick={() => setLogoutOpen(true)}>
              <LogOut className="h-4 w-4" />
              Log out
            </Button>
          </div>
        </div>
      </section>

      <Dialog open={logoutOpen} onOpenChange={(open) => !open && !loggingOut && setLogoutOpen(false)}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>Log out?</DialogTitle>
            <DialogDescription>
              You will be signed out and your Bearer token will be revoked. You can sign in again at
              any time.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setLogoutOpen(false)} disabled={loggingOut}>
              Cancel
            </Button>
            <Button variant="secondary" onClick={handleLogout} disabled={loggingOut}>
              <LogOut className="h-4 w-4" />
              {loggingOut ? 'Logging out…' : 'Log out'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function extractErrors(err: unknown): FieldErrors | null {
  if (typeof err !== 'object' || !err || !('response' in err)) return null
  const r = (err as { response?: { data?: { errors?: FieldErrors } } }).response
  return r?.data?.errors ?? null
}
