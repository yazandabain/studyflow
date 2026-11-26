import { Link } from 'react-router-dom'
import {
  BookOpen,
  Calendar as CalendarIcon,
  Flame,
  ListTodo,
  Timer,
  User as UserIcon,
} from 'lucide-react'

import { Skeleton } from '@/components/ui/skeleton'
import { useAdminStats, useAdminUsers } from '@/hooks/use-admin'
import { cn } from '@/lib/utils'
import type { AdminUserRow } from '@/types'

interface StatCardProps {
  label: string
  value: number | string
  sub?: string
  color: string
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>
}

function StatCard({ label, value, sub, color, icon: Icon }: StatCardProps) {
  return (
    <div className="flex-1 rounded-xl border border-border-default bg-bg-surface p-4">
      <div
        className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg"
        style={{ background: `${color}1a` }}
      >
        <Icon className="h-4 w-4" style={{ color }} />
      </div>
      <div className="text-[28px] font-extrabold leading-none tracking-tight text-text-primary">
        {value}
      </div>
      <div className="mt-1 text-[12px] font-semibold text-text-secondary">{label}</div>
      {sub ? <div className="text-[11px] text-text-tertiary">{sub}</div> : null}
    </div>
  )
}

function MiniBar({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full border border-border-default bg-bg-subtle">
        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
      </div>
      <span className="w-7 text-right font-mono text-[11px] text-text-tertiary">{value}</span>
    </div>
  )
}

export default function AdminPage() {
  const { data: stats, isLoading: statsLoading } = useAdminStats()
  const { data: users, isLoading: usersLoading } = useAdminUsers('current_streak')

  const top5 = (users ?? []).slice().sort((a, b) => b.pomodoro_sessions_count - a.pomodoro_sessions_count).slice(0, 5)
  const maxTasks = Math.max(1, ...top5.map((u) => u.tasks_count))
  const maxSessions = Math.max(1, ...top5.map((u) => u.study_sessions_count))
  const maxPomodoros = Math.max(1, ...top5.map((u) => u.pomodoro_sessions_count))

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[18px] font-extrabold tracking-tight text-text-primary">
          System Overview
        </h2>
        <p className="mt-1 text-[13px] text-text-secondary">
          Platform-wide statistics across all{' '}
          <span className="font-semibold text-text-primary">{stats?.totals.users ?? '…'}</span>{' '}
          registered users.
        </p>
      </div>

      {statsLoading || !stats ? (
        <div className="flex gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-[110px] flex-1 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="flex flex-wrap gap-4">
          <StatCard
            icon={UserIcon}
            label="Total Users"
            value={stats.totals.users}
            sub={`${stats.totals.admins} admin · ${stats.totals.students} students`}
            color="#2563EB"
          />
          <StatCard
            icon={BookOpen}
            label="Total Subjects"
            value={stats.totals.subjects}
            sub="across all users"
            color="#7C3AED"
          />
          <StatCard
            icon={ListTodo}
            label="Total Tasks"
            value={stats.totals.tasks}
            sub="active + completed"
            color="#0D9488"
          />
          <StatCard
            icon={CalendarIcon}
            label="Study Sessions"
            value={stats.totals.study_sessions}
            sub="scheduled blocks"
            color="#EA580C"
          />
          <StatCard
            icon={Timer}
            label="Pomodoro Sessions"
            value={stats.totals.pomodoro_sessions}
            sub="completed intervals"
            color="#D97706"
          />
        </div>
      )}

      <section className="overflow-hidden rounded-xl border border-border-default bg-bg-surface">
        <header className="flex items-center justify-between border-b border-border-default px-5 py-3">
          <span className="text-[14px] font-bold text-text-primary">Most Active Users</span>
          <Link
            to="/admin/users"
            className="text-[12px] font-semibold text-primary-600 hover:text-primary-700"
          >
            View all users →
          </Link>
        </header>

        {usersLoading ? (
          <div className="space-y-2 p-4">
            <Skeleton className="h-12 rounded-lg" />
            <Skeleton className="h-12 rounded-lg" />
            <Skeleton className="h-12 rounded-lg" />
          </div>
        ) : top5.length === 0 ? (
          <p className="px-5 py-6 text-[13px] text-text-tertiary">No users yet.</p>
        ) : (
          <div className="overflow-x-auto"><div className="grid min-w-[640px] grid-cols-[2fr_1fr_1fr_1fr_1fr]">
            {['User', 'Tasks', 'Sessions', 'Pomodoros', 'Streak'].map((h) => (
              <div
                key={h}
                className="border-b border-border-default bg-bg-subtle px-4 py-2 text-[11px] font-bold uppercase tracking-wide text-text-tertiary"
              >
                {h}
              </div>
            ))}
            {top5.map((u, i) => (
              <RowCells
                key={u.id}
                u={u}
                last={i === top5.length - 1}
                maxTasks={maxTasks}
                maxSessions={maxSessions}
                maxPomodoros={maxPomodoros}
              />
            ))}
          </div></div>
        )}
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-border-default bg-bg-surface p-5">
          <div className="mb-3 text-[13px] font-bold text-text-primary">Role Distribution</div>
          <div className="space-y-3">
            {stats
              ? [
                  { role: 'Admin', count: stats.totals.admins, color: '#C2410C' },
                  { role: 'Student', count: stats.totals.students, color: '#2563EB' },
                ].map((r) => {
                  const pct =
                    stats.totals.users > 0
                      ? Math.round((r.count / stats.totals.users) * 100)
                      : 0
                  return (
                    <div key={r.role}>
                      <div className="mb-1 flex justify-between">
                        <span className="text-[12px] font-semibold text-text-primary">
                          {r.role}
                        </span>
                        <span className="text-[12px] text-text-tertiary">
                          {r.count} users · {pct}%
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full border border-border-default bg-bg-subtle">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${pct}%`, background: r.color }}
                        />
                      </div>
                    </div>
                  )
                })
              : null}
          </div>
        </div>

        <div className="rounded-xl border border-border-default bg-bg-surface p-5">
          <div className="mb-3 text-[13px] font-bold text-text-primary">Activity (Last 7 Days)</div>
          {stats ? (
            <div className="space-y-2">
              {[
                { label: 'Active users', value: `${stats.last_7_days.active_users} / ${stats.totals.users}`, color: '#2563EB' },
                { label: 'Sessions created', value: stats.last_7_days.sessions_created, color: '#EA580C' },
                { label: 'Pomodoros logged', value: stats.last_7_days.pomodoros_logged, color: '#D97706' },
                { label: 'Tasks completed', value: stats.last_7_days.tasks_completed, color: '#16A34A' },
              ].map((s) => (
                <div
                  key={s.label}
                  className="flex items-center justify-between border-b border-border-default py-1.5 last:border-0"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ background: s.color }}
                    />
                    <span className="text-[12px] text-text-secondary">{s.label}</span>
                  </div>
                  <span className="font-mono text-[13px] font-bold text-text-primary">
                    {s.value}
                  </span>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}

function RowCells({
  u,
  last,
  maxTasks,
  maxSessions,
  maxPomodoros,
}: {
  u: AdminUserRow
  last: boolean
  maxTasks: number
  maxSessions: number
  maxPomodoros: number
}) {
  const cls = cn('px-4 py-2.5 flex items-center', last ? '' : 'border-b border-border-default')
  return (
    <>
      <div className={cn(cls, 'gap-3')}>
        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary-50 text-[10px] font-bold text-primary-700">
          {u.name
            .split(' ')
            .filter(Boolean)
            .slice(0, 2)
            .map((p) => p[0]?.toUpperCase())
            .join('')}
        </div>
        <div className="min-w-0">
          <div className="truncate text-[13px] font-medium text-text-primary">{u.name}</div>
          <div className="truncate text-[11px] text-text-tertiary">{u.email}</div>
        </div>
      </div>
      <div className={cls}>
        <MiniBar value={u.tasks_count} max={maxTasks} color="#0D9488" />
      </div>
      <div className={cls}>
        <MiniBar value={u.study_sessions_count} max={maxSessions} color="#EA580C" />
      </div>
      <div className={cls}>
        <MiniBar value={u.pomodoro_sessions_count} max={maxPomodoros} color="#D97706" />
      </div>
      <div className={cn(cls, 'gap-1.5')}>
        {u.current_streak > 0 ? (
          <>
            <Flame className="h-3.5 w-3.5 text-[#EA580C]" />
            <span className="text-[13px] font-semibold text-text-primary">
              {u.current_streak}d
            </span>
          </>
        ) : (
          <span className="text-[12px] text-text-disabled">—</span>
        )}
      </div>
    </>
  )
}
