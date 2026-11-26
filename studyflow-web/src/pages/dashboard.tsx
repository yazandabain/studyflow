import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Calendar as CalendarIcon, Flame, ListTodo, Play, Timer } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { SubjectBadge } from '@/components/subjects/subject-badge'
import { TaskDetailModal } from '@/components/tasks/task-detail-modal'
import { useAuth } from '@/contexts/auth-context'
import { useStreak } from '@/hooks/use-pomodoros'
import { useStudySessions } from '@/hooks/use-study-sessions'
import { useTasks } from '@/hooks/use-tasks'
import {
  addDays,
  durationMinutes,
  endOfIsoWeek,
  formatTime,
  sameLocalDay,
  startOfIsoWeek,
} from '@/lib/dates'
import { cn } from '@/lib/utils'
import { PRIORITY_COLORS, PRIORITY_LABELS, type Task } from '@/types'

function greeting(date: Date): string {
  const h = date.getHours()
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}

function Ring({
  value,
  max,
  size = 80,
  stroke = 8,
  color = '#2563EB',
}: {
  value: number
  max: number
  size?: number
  stroke?: number
  color?: string
}) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const pct = max > 0 ? Math.min(1, value / max) : 0
  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#E2E8F0" strokeWidth={stroke} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeDasharray={c}
        strokeDashoffset={c * (1 - pct)}
        strokeLinecap="round"
        style={{ transition: 'stroke-dashoffset 0.5s ease' }}
      />
    </svg>
  )
}

interface StatCardProps {
  label: string
  children: React.ReactNode
  icon: React.ReactNode
}

function StatCard({ label, icon, children }: StatCardProps) {
  return (
    <div className="rounded-xl border border-border-default bg-bg-surface p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-wider text-text-tertiary">
          {label}
        </span>
        {icon}
      </div>
      {children}
    </div>
  )
}

export default function DashboardPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const today = useMemo(() => new Date(), [])

  const { data: streak, isLoading: streakLoading } = useStreak()
  const { data: dueToday, isLoading: tasksLoading } = useTasks({ list: 'today' })

  const weekStart = useMemo(() => startOfIsoWeek(today), [today])
  const weekEnd = useMemo(() => endOfIsoWeek(today), [today])
  const { data: weekSessions = [], isLoading: sessionsLoading } = useStudySessions({
    from: weekStart.toISOString(),
    to: weekEnd.toISOString(),
  })

  const todaySessions = useMemo(
    () =>
      weekSessions
        .filter((s) => sameLocalDay(new Date(s.start_time), today))
        .sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime()),
    [weekSessions, today],
  )

  const upcomingSessions = useMemo(
    () =>
      weekSessions
        .filter((s) => new Date(s.end_time).getTime() >= today.getTime())
        .sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime())
        .slice(0, 5),
    [weekSessions, today],
  )

  const nextSession = todaySessions.find((s) => new Date(s.end_time).getTime() >= today.getTime())

  const goal = streak?.goal_minutes ?? 0
  const todayMinutes = streak?.today_minutes ?? 0
  const focusPct = goal > 0 ? Math.round((todayMinutes / goal) * 100) : 0
  const minutesLeft = Math.max(0, goal - todayMinutes)

  const dueCount = dueToday?.length ?? 0
  const priorityBreakdown = useMemo(() => {
    const counts: Record<1 | 2 | 3, number> = { 1: 0, 2: 0, 3: 0 }
    for (const t of dueToday ?? []) {
      if (t.priority) counts[t.priority]++
    }
    return counts
  }, [dueToday])

  const minutesByDay = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
    const map = new Map<string, number>()
    for (const d of days) map.set(d.toDateString(), 0)
    for (const s of weekSessions) {
      const start = new Date(s.start_time)
      const key = start.toDateString()
      if (map.has(key)) {
        map.set(key, (map.get(key) ?? 0) + durationMinutes(s.start_time, s.end_time))
      }
    }
    return days.map((d) => ({ day: d, minutes: map.get(d.toDateString()) ?? 0 }))
  }, [weekSessions, weekStart])

  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null)

  const firstName = user?.name?.split(' ')[0] ?? ''
  const dateStr = today.toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return (
    <div className="relative space-y-6 pb-24">
      <div>
        <h2 className="text-[22px] font-extrabold tracking-tight text-text-primary">
          {greeting(today)}{firstName ? `, ${firstName}` : ''} 👋
        </h2>
        <p className="mt-1 text-[13px] text-text-secondary">{dateStr}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Current Streak"
          icon={<Flame className="h-4 w-4 text-[#EA580C]" />}
        >
          {streakLoading ? (
            <Skeleton className="h-12 w-24 rounded-md" />
          ) : (
            <>
              <div className="flex items-baseline gap-1">
                <span className="text-[40px] font-extrabold leading-none tracking-tight text-text-primary">
                  {streak?.current_streak ?? 0}
                </span>
                <span className="text-[13px] text-text-secondary">
                  {streak?.current_streak === 1 ? 'day' : 'days'}
                </span>
              </div>
              <p className="mt-1 text-[12px] text-text-tertiary">
                Longest: {streak?.longest_streak ?? 0} days
              </p>
            </>
          )}
        </StatCard>

        <StatCard
          label="Today's Focus"
          icon={<Timer className="h-4 w-4 text-primary-600" />}
        >
          {streakLoading ? (
            <Skeleton className="h-20 w-full rounded-md" />
          ) : (
            <div className="flex items-center gap-3">
              <div className="relative shrink-0">
                <Ring value={todayMinutes} max={goal} size={80} stroke={8} />
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-[15px] font-extrabold leading-none text-text-primary">
                    {goal > 0 ? `${focusPct}%` : '—'}
                  </span>
                </div>
              </div>
              <div>
                <div className="text-[20px] font-bold tracking-tight text-text-primary">
                  {todayMinutes}
                  <span className="text-[12px] font-normal text-text-secondary"> / {goal}</span>
                </div>
                <div className="text-[12px] text-text-tertiary">minutes today</div>
                {goal > 0 ? (
                  <span
                    className={cn(
                      'mt-1.5 inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold',
                      streak?.goal_met_today
                        ? 'border-success-border bg-success-bg text-success-text'
                        : 'border-primary-100 bg-primary-50 text-primary-600',
                    )}
                  >
                    {streak?.goal_met_today ? 'Goal met' : `${minutesLeft} min left`}
                  </span>
                ) : null}
              </div>
            </div>
          )}
        </StatCard>

        <StatCard
          label="Due Today"
          icon={<ListTodo className="h-4 w-4 text-text-tertiary" />}
        >
          {tasksLoading ? (
            <Skeleton className="h-12 w-24 rounded-md" />
          ) : (
            <>
              <div className="flex items-baseline gap-1">
                <span className="text-[40px] font-extrabold leading-none tracking-tight text-text-primary">
                  {dueCount}
                </span>
                <span className="text-[13px] text-text-secondary">
                  {dueCount === 1 ? 'task' : 'tasks'}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {([1, 2, 3] as const).map((p) =>
                  priorityBreakdown[p] > 0 ? (
                    <span
                      key={p}
                      className="rounded-full border px-2 py-0.5 text-[10px] font-semibold"
                      style={{
                        borderColor: `${PRIORITY_COLORS[p]}55`,
                        background: `${PRIORITY_COLORS[p]}18`,
                        color: PRIORITY_COLORS[p],
                      }}
                    >
                      {priorityBreakdown[p]} {PRIORITY_LABELS[p].toLowerCase()}
                    </span>
                  ) : null,
                )}
              </div>
            </>
          )}
        </StatCard>

        <StatCard
          label="Sessions Today"
          icon={<CalendarIcon className="h-4 w-4 text-text-tertiary" />}
        >
          {sessionsLoading ? (
            <Skeleton className="h-12 w-24 rounded-md" />
          ) : (
            <>
              <div className="flex items-baseline gap-1">
                <span className="text-[40px] font-extrabold leading-none tracking-tight text-text-primary">
                  {todaySessions.length}
                </span>
                <span className="text-[13px] text-text-secondary">scheduled</span>
              </div>
              <p className="mt-1 text-[12px] text-text-tertiary">
                {nextSession
                  ? `Next at ${formatTime(nextSession.start_time)}`
                  : todaySessions.length > 0
                    ? 'All sessions complete'
                    : 'Nothing scheduled'}
              </p>
            </>
          )}
        </StatCard>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className="overflow-hidden rounded-xl border border-border-default bg-bg-surface shadow-sm">
          <header className="flex items-center justify-between border-b border-border-default px-5 py-3.5">
            <div className="flex items-center gap-2">
              <span className="text-[14px] font-bold text-text-primary">Tasks Due Today</span>
              <span className="rounded-full border border-primary-100 bg-primary-50 px-2 py-[1px] text-[11px] font-semibold text-primary-600">
                {dueCount}
              </span>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link to="/tasks">View all</Link>
            </Button>
          </header>
          <div className="divide-y divide-border-default">
            {tasksLoading ? (
              <div className="p-4">
                <Skeleton className="h-12 rounded-md" />
              </div>
            ) : dueCount === 0 ? (
              <p className="px-5 py-8 text-center text-[13px] text-text-tertiary">
                Nothing due today. Enjoy the breathing room.
              </p>
            ) : (
              (dueToday ?? []).slice(0, 8).map((t) => <TaskRow key={t.id} task={t} onClick={(task) => setSelectedTaskId(task.id)} />)
            )}
          </div>
        </section>

        <div className="flex flex-col gap-4">
          <section className="overflow-hidden rounded-xl border border-border-default bg-bg-surface shadow-sm">
            <header className="flex items-center justify-between border-b border-border-default px-5 py-3.5">
              <span className="text-[14px] font-bold text-text-primary">Upcoming Sessions</span>
              <Button asChild variant="ghost" size="sm">
                <Link to="/calendar">Calendar</Link>
              </Button>
            </header>
            <div className="flex flex-col gap-1 px-3 py-2">
              {sessionsLoading ? (
                <Skeleton className="m-2 h-12 rounded-md" />
              ) : upcomingSessions.length === 0 ? (
                <p className="px-3 py-6 text-center text-[12px] text-text-tertiary">
                  No upcoming sessions this week.
                </p>
              ) : (
                upcomingSessions.map((s) => {
                  const color = s.task?.subject?.color ?? '#94A3B8'
                  const start = new Date(s.start_time)
                  const sameDay = sameLocalDay(start, today)
                  return (
                    <Link
                      key={s.id}
                      to="/calendar"
                      className="flex items-center gap-3 rounded-md px-2 py-2.5 hover:bg-bg-hover"
                    >
                      <div
                        className="h-9 w-[3px] shrink-0 rounded-full"
                        style={{ background: color }}
                      />
                      <div className="min-w-0 flex-1">
                        <div
                          className={cn(
                            'truncate text-[13px] font-medium text-text-primary',
                            s.completed && 'text-text-tertiary line-through',
                          )}
                        >
                          {s.task?.title ?? 'Untitled task'}
                        </div>
                        <div className="mt-0.5 text-[11px] text-text-tertiary">
                          {sameDay
                            ? 'Today'
                            : start.toLocaleDateString(undefined, { weekday: 'short' })}{' '}
                          · {formatTime(s.start_time)} – {formatTime(s.end_time)}
                        </div>
                      </div>
                      {s.task?.subject ? <SubjectBadge subject={s.task.subject} /> : null}
                    </Link>
                  )
                })
              )}
            </div>
          </section>

          <section className="rounded-xl border border-border-default bg-bg-surface p-5 shadow-sm">
            <header className="mb-3 flex items-center justify-between">
              <span className="text-[13px] font-bold text-text-primary">This Week</span>
              <span className="text-[11px] text-text-tertiary">Mon – Sun</span>
            </header>
            <div className="space-y-1.5">
              {minutesByDay.map(({ day, minutes }) => {
                const isToday = sameLocalDay(day, today)
                const max = streak?.goal_minutes ?? 120
                const pct = Math.min(100, (minutes / max) * 100)
                return (
                  <div key={day.toDateString()} className="flex items-center gap-2.5">
                    <span
                      className={cn(
                        'w-7 text-[11px]',
                        isToday
                          ? 'font-bold text-primary-600'
                          : 'text-text-tertiary',
                      )}
                    >
                      {day.toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 3)}
                    </span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full border border-border-default bg-bg-subtle">
                      <div
                        className="h-full rounded-full transition-[width] duration-500"
                        style={{
                          width: `${pct}%`,
                          background: isToday
                            ? '#2563EB'
                            : minutes >= max
                              ? '#16A34A'
                              : '#93C5FD',
                        }}
                      />
                    </div>
                    <span className="w-10 text-right font-mono text-[11px] text-text-tertiary">
                      {minutes ? `${minutes}m` : '—'}
                    </span>
                  </div>
                )
              })}
            </div>
          </section>
        </div>
      </div>

      <button
        type="button"
        onClick={() => navigate('/pomodoro')}
        className="fixed bottom-7 right-7 z-50 flex items-center gap-2 rounded-full bg-primary-600 px-5 py-3 text-[13px] font-semibold text-white shadow-[0_4px_16px_rgba(37,99,235,0.4)] transition-all hover:scale-[1.03] hover:bg-primary-700"
      >
        <Play className="h-3.5 w-3.5 fill-white" />
        Start Pomodoro
      </button>

      <TaskDetailModal
        taskId={selectedTaskId}
        open={selectedTaskId !== null}
        onOpenChange={(o) => !o && setSelectedTaskId(null)}
      />
    </div>
  )
}

function TaskRow({ task, onClick }: { task: Task; onClick: (task: Task) => void }) {
  const color = task.subject?.color ?? '#94A3B8'
  return (
    <button
      type="button"
      onClick={() => onClick(task)}
      className="flex w-full items-center gap-3 px-5 py-2.5 text-left transition-colors hover:bg-bg-hover"
    >
      <span
        className="h-1.5 w-1.5 shrink-0 rounded-full"
        style={{
          background: task.priority ? PRIORITY_COLORS[task.priority] : '#CBD5E1',
        }}
        aria-label={task.priority ? PRIORITY_LABELS[task.priority] : 'No priority'}
      />
      <div className="min-w-0 flex-1">
        <div
          className={cn(
            'truncate text-[13px] font-semibold',
            task.completed ? 'text-text-tertiary line-through' : 'text-text-primary',
          )}
        >
          {task.title}
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-text-tertiary">
          {task.subject ? <SubjectBadge subject={task.subject} /> : <span>Inbox</span>}
          {(task.tags ?? []).slice(0, 3).map((t) => (
            <span
              key={t.id}
              className="rounded-full border border-border-default bg-bg-subtle px-1.5 py-0.5 text-[10px]"
            >
              {t.name}
            </span>
          ))}
        </div>
      </div>
      <span className="shrink-0 text-[11px] font-medium" style={{ color }}>
        Due today
      </span>
    </button>
  )
}
