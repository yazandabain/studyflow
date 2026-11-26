import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { CalendarRange, CheckSquare, Eye, EyeOff, Loader2, Timer, Zap } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { useAuth } from '@/contexts/auth-context'
import { cn } from '@/lib/utils'

type Mode = 'login' | 'register'

interface FieldErrors {
  name?: string
  email?: string
  password?: string
  password_confirmation?: string
  terms?: string
  form?: string
}

const FEATURES = [
  { icon: CheckSquare, title: 'Capture tasks instantly', desc: 'One-line inbox for fast task entry' },
  { icon: CalendarRange, title: 'Visual study planning', desc: 'Drag tasks onto a weekly calendar' },
  { icon: Timer, title: 'Focus tracking', desc: 'Pomodoro timer with streak system' },
]

function passwordStrength(pw: string): { score: 0 | 1 | 2 | 3 | 4; label: string } {
  if (pw.length === 0) return { score: 0, label: '' }
  if (pw.length < 8) return { score: 1, label: 'Too short' }
  let score: 0 | 1 | 2 | 3 | 4 = 2
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score = 3
  if (score === 3 && /\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score = 4
  const label = score === 4 ? 'Strong' : score === 3 ? 'Good' : 'Okay'
  return { score, label }
}

function extractFieldErrors(err: unknown): FieldErrors {
  if (axios.isAxiosError(err) && err.response?.status === 422) {
    const data = err.response.data as { errors?: Record<string, string[]>; message?: string }
    const fields: FieldErrors = {}
    if (data.errors) {
      for (const key of Object.keys(data.errors) as Array<keyof FieldErrors>) {
        fields[key] = data.errors[key]?.[0]
      }
    }
    if (!Object.keys(fields).length && data.message) fields.form = data.message
    return fields
  }
  if (axios.isAxiosError(err)) {
    return { form: err.response?.data?.message ?? err.message ?? 'Request failed.' }
  }
  return { form: 'Unexpected error.' }
}

export default function LoginPage() {
  const { token, isLoading, login, register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [mode, setMode] = useState<Mode>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [submitting, setSubmitting] = useState(false)

  const strength = useMemo(() => passwordStrength(password), [password])

  useEffect(() => {
    setErrors({})
  }, [mode])

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-bg-page text-text-secondary">
        Loading…
      </div>
    )
  }
  if (token) {
    const target = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? '/dashboard'
    return <Navigate to={target} replace />
  }

  function clientValidate(): FieldErrors {
    const next: FieldErrors = {}
    if (mode === 'register' && !name.trim()) next.name = 'Name is required'
    if (!email.includes('@')) next.email = 'Enter a valid email address'
    if (password.length < 8) next.password = 'Password must be at least 8 characters'
    if (mode === 'register' && password !== passwordConfirm) {
      next.password_confirmation = 'Passwords do not match'
    }
    if (mode === 'register' && !acceptedTerms) next.terms = 'You must accept the terms'
    return next
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const localErrors = clientValidate()
    setErrors(localErrors)
    if (Object.keys(localErrors).length > 0) return

    setSubmitting(true)
    try {
      if (mode === 'login') {
        await login({ email, password })
      } else {
        await register({
          name: name.trim(),
          email,
          password,
          password_confirmation: passwordConfirm,
        })
      }
      const target = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? '/dashboard'
      navigate(target, { replace: true })
    } catch (err) {
      setErrors(extractFieldErrors(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex h-screen font-sans">
      <div className="relative hidden flex-1 flex-col overflow-hidden bg-primary-600 px-14 py-12 text-white md:flex">
        <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.06]" aria-hidden="true">
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="white" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />
        </svg>
        <div className="pointer-events-none absolute -right-20 -top-20 h-80 w-80 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -left-10 -bottom-16 h-60 w-60 rounded-full bg-white/[0.07]" />

        <div className="relative flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15">
            <Zap className="h-4 w-4" />
          </div>
          <span className="text-lg font-extrabold tracking-tight">StudyFlow</span>
        </div>

        <div className="relative mt-auto max-w-md">
          <h2 className="text-[38px] font-extrabold leading-tight tracking-tight">
            Plan smarter,<br />study deeper.
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-white/80">
            A focused workspace for university students — capture tasks, schedule sessions, and
            track your focus time in one place.
          </p>

          <ul className="mt-10 space-y-5">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <li key={title} className="flex items-start gap-3">
                <div className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-lg bg-white/15">
                  <Icon className="h-[18px] w-[18px]" />
                </div>
                <div>
                  <div className="text-[14px] font-semibold">{title}</div>
                  <div className="text-[12px] text-white/70">{desc}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative mt-auto pt-12 text-[12px] text-white/60">
          © {new Date().getFullYear()} StudyFlow. Built for focused study.
        </p>
      </div>

      <div className="flex w-full max-w-[460px] flex-col justify-center overflow-y-auto bg-bg-page p-8">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-6">
            <h1 className="text-[22px] font-extrabold tracking-tight text-text-primary">
              {mode === 'login' ? 'Welcome back' : 'Create your account'}
            </h1>
            <p className="mt-1 text-[13px] text-text-secondary">
              {mode === 'login'
                ? 'Sign in to continue to your study workspace.'
                : 'Start organising your subjects and study time.'}
            </p>
          </div>

          <Tabs value={mode} onValueChange={(v) => setMode(v as Mode)} className="mb-5">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">Sign in</TabsTrigger>
              <TabsTrigger value="register">Create account</TabsTrigger>
            </TabsList>
            <TabsContent value="login" />
            <TabsContent value="register" />
          </Tabs>

          {errors.form ? (
            <div className="mb-4 rounded-md border border-danger-border bg-danger-bg px-3 py-2 text-[12px] text-danger-text">
              {errors.form}
            </div>
          ) : null}

          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            {mode === 'register' ? (
              <div>
                <label htmlFor="name" className="mb-1.5 block text-[12px] font-semibold text-text-secondary">
                  Name
                </label>
                <Input
                  id="name"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={cn('h-10', errors.name && 'border-danger-text ring-2 ring-danger-text/20')}
                />
                {errors.name ? (
                  <p className="mt-1 text-[11px] text-danger-text">{errors.name}</p>
                ) : null}
              </div>
            ) : null}

            <div>
              <label htmlFor="email" className="mb-1.5 block text-[12px] font-semibold text-text-secondary">
                Email
              </label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={cn('h-10', errors.email && 'border-danger-text ring-2 ring-danger-text/20')}
              />
              {errors.email ? (
                <p className="mt-1 text-[11px] text-danger-text">{errors.email}</p>
              ) : null}
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="password" className="text-[12px] font-semibold text-text-secondary">
                  Password
                </label>
                {mode === 'login' ? (
                  <button
                    type="button"
                    className="text-[11px] font-medium text-primary-600 hover:underline"
                    onClick={() => setErrors({ form: 'Password reset is not yet available.' })}
                  >
                    Forgot password?
                  </button>
                ) : null}
              </div>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={cn(
                    'h-10 pr-10',
                    errors.password && 'border-danger-text ring-2 ring-danger-text/20',
                  )}
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-text-tertiary hover:text-text-primary"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password ? (
                <p className="mt-1 text-[11px] text-danger-text">{errors.password}</p>
              ) : null}

              {mode === 'register' && password.length > 0 ? (
                <div className="mt-2">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4].map((seg) => {
                      const filled = strength.score >= seg
                      const color =
                        strength.score >= 3
                          ? 'bg-success-text'
                          : strength.score === 2
                            ? 'bg-warning-text'
                            : 'bg-danger-text'
                      return (
                        <span
                          key={seg}
                          className={cn(
                            'h-1.5 flex-1 rounded-full transition-colors',
                            filled ? color : 'bg-border-default',
                          )}
                        />
                      )
                    })}
                  </div>
                  <p className="mt-1 text-[11px] text-text-tertiary">
                    {strength.label}{' '}
                    {strength.score < 2 ? '— at least 8 characters' : ''}
                  </p>
                </div>
              ) : null}
            </div>

            {mode === 'register' ? (
              <div>
                <label htmlFor="password_confirmation" className="mb-1.5 block text-[12px] font-semibold text-text-secondary">
                  Confirm password
                </label>
                <Input
                  id="password_confirmation"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={passwordConfirm}
                  onChange={(e) => setPasswordConfirm(e.target.value)}
                  className={cn(
                    'h-10',
                    errors.password_confirmation &&
                      'border-danger-text ring-2 ring-danger-text/20',
                  )}
                />
                {errors.password_confirmation ? (
                  <p className="mt-1 text-[11px] text-danger-text">{errors.password_confirmation}</p>
                ) : null}
              </div>
            ) : null}

            {mode === 'register' ? (
              <div>
                <label className="flex items-start gap-2 text-[12px] text-text-secondary">
                  <Checkbox
                    checked={acceptedTerms}
                    onCheckedChange={(checked) => setAcceptedTerms(checked === true)}
                    className="mt-0.5"
                  />
                  <span>
                    I agree to the StudyFlow terms of service and acknowledge the privacy policy.
                  </span>
                </label>
                {errors.terms ? (
                  <p className="mt-1 text-[11px] text-danger-text">{errors.terms}</p>
                ) : null}
              </div>
            ) : null}

            <Button
              type="submit"
              disabled={submitting}
              className="h-10 w-full justify-center bg-primary-600 hover:bg-primary-700"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {mode === 'login' ? 'Signing in…' : 'Creating account…'}
                </>
              ) : mode === 'login' ? (
                'Sign in'
              ) : (
                'Create account'
              )}
            </Button>
          </form>

          <div className="my-6 flex items-center gap-3 text-[11px] uppercase tracking-wide text-text-tertiary">
            <span className="h-px flex-1 bg-border-default" />
            or
            <span className="h-px flex-1 bg-border-default" />
          </div>

          <p className="text-center text-[12px] text-text-secondary">
            {mode === 'login' ? (
              <>
                New to StudyFlow?{' '}
                <button
                  type="button"
                  className="font-semibold text-primary-600 hover:underline"
                  onClick={() => setMode('register')}
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  className="font-semibold text-primary-600 hover:underline"
                  onClick={() => setMode('login')}
                >
                  Sign in
                </button>
              </>
            )}
          </p>

        </div>
      </div>
    </div>
  )
}
