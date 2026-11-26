import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ChevronDown,
  Flame,
  Pause,
  Play,
  RotateCcw,
  Timer as TimerIcon,
  Trash2,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { SubjectBadge } from '@/components/subjects/subject-badge'
import {
  useCreatePomodoro,
  useDeletePomodoro,
  usePomodoros,
  useStreak,
} from '@/hooks/use-pomodoros'
import { useTasks } from '@/hooks/use-tasks'
import { cn } from '@/lib/utils'
import { formatTime } from '@/lib/dates'
import type { PomodoroSession, Task } from '@/types'

function getStoredFocusMinutes(): number {
  const stored = localStorage.getItem('studyflow.timer_minutes')
  const n = Number(stored)
  return Number.isFinite(n) && n >= 1 && n <= 120 ? n : 25
}

const RING_SIZE = 220
const RING_STROKE = 11
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2
const CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS

function pad(n: number) {
  return String(n).padStart(2, '0')
}

function startOfTodayUtc(): string {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d.toISOString()
}

function endOfTodayUtc(): string {
  const d = new Date()
  d.setHours(23, 59, 59, 999)
  return d.toISOString()
}

export default function PomodoroPage() {
  const { data: streak } = useStreak()
  const { data: tasks } = useTasks({ completed: false })
  const { data: today, isLoading: todayLoading } = usePomodoros({
    from: startOfTodayUtc(),
    to: endOfTodayUtc(),
  })
  const createPomodoro = useCreatePomodoro()
  const deletePomodoro = useDeletePomodoro()

  const [focusMinutes] = useState(getStoredFocusMinutes)
  const [activeTaskId, setActiveTaskId] = useState<number | null>(null)
  const [secondsLeft, setSecondsLeft] = useState(() => getStoredFocusMinutes() * 60)
  const [running, setRunning] = useState(false)
  const startedAtRef = useRef<Date | null>(null)
  const intervalRef = useRef<number | null>(null)

  const activeTask = useMemo<Task | null>(
    () => (tasks ?? []).find((t) => t.id === activeTaskId) ?? null,
    [tasks, activeTaskId],
  )
  const accent = activeTask?.subject?.color ?? '#2563EB'
  const totalSeconds = focusMinutes * 60
  const progress = (totalSeconds - secondsLeft) / totalSeconds

  useEffect(() => {
    if (activeTaskId == null && tasks && tasks.length > 0) {
      setActiveTaskId(tasks[0].id)
    }
  }, [tasks, activeTaskId])

  function tick() {
    setSecondsLeft((prev) => Math.max(0, prev - 1))
  }

  useEffect(() => {
    if (!running) return
    intervalRef.current = window.setInterval(tick, 1000)
    return () => {
      if (intervalRef.current !== null) {
        window.clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [running])

  useEffect(() => {
    if (secondsLeft !== 0 || !running) return
    setRunning(false)
    const startedAt = startedAtRef.current
    const taskId = activeTaskId
    startedAtRef.current = null
    if (!startedAt || taskId == null) {
      setSecondsLeft(focusMinutes * 60)
      return
    }
    const endedAt = new Date()
    void createPomodoro
      .mutateAsync({
        task_id: taskId,
        duration_minutes: focusMinutes,
        started_at: startedAt.toISOString(),
        ended_at: endedAt.toISOString(),
      })
      .finally(() => {
        setSecondsLeft(focusMinutes * 60)
      })
  }, [secondsLeft, running, activeTaskId, createPomodoro, focusMinutes])

  function handlePlayPause() {
    if (!activeTaskId) return
    if (!running && !startedAtRef.current) {
      startedAtRef.current = new Date()
    }
    setRunning((r) => !r)
  }

  function handleReset() {
    setRunning(false)
    startedAtRef.current = null
    setSecondsLeft(focusMinutes * 60)
  }

  const minutes = Math.floor(secondsLeft / 60)
  const seconds = secondsLeft % 60
  const status = running ? 'Focusing' : startedAtRef.current ? 'Paused' : 'Ready'

  const todayMinutes = streak?.today_minutes ?? 0
  const goalMinutes = streak?.goal_minutes ?? 120
  const goalProgress = goalMinutes > 0 ? Math.min(1, todayMinutes / goalMinutes) : 0

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border-default bg-bg-surface p-[18px_20px]">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <Flame
              className={cn('h-5 w-5', (streak?.current_streak ?? 0) > 0 ? 'text-warning-text' : 'text-text-tertiary')}
            />
            <div>
              <div className="text-[12px] uppercase tracking-wide text-text-tertiary">Today</div>
              <div className="text-[16px] font-bold text-text-primary">
                {todayMinutes} / {goalMinutes} min
              </div>
            </div>
          </div>
          <div className="flex-1">
            <div className="h-2 w-full overflow-hidden rounded-full bg-bg-subtle">
              <div
                className="h-full rounded-full bg-primary-600 transition-all"
                style={{ width: `${goalProgress * 100}%` }}
              />
            </div>
            <div className="mt-1 flex items-center justify-between text-[11px] text-text-tertiary">
              <span>
                Streak: <strong className="text-text-primary">{streak?.current_streak ?? 0}</strong>{' '}
                {(streak?.current_streak ?? 0) === 1 ? 'day' : 'days'}
              </span>
              <span>Longest: {streak?.longest_streak ?? 0}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
        <div className="rounded-xl border border-border-default bg-bg-surface p-8">
          <div className="mb-6 flex justify-center">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex items-center gap-2 rounded-full border border-border-default bg-bg-subtle px-3 py-1.5 text-[13px] font-medium text-text-primary hover:border-border-strong"
                >
                  {activeTask?.subject ? (
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ background: activeTask.subject.color }}
                    />
                  ) : null}
                  <span className="max-w-[300px] truncate">
                    {activeTask?.title ?? 'Pick a task to focus on'}
                  </span>
                  {activeTask?.subject ? (
                    <span className="text-text-tertiary">· {activeTask.subject.name}</span>
                  ) : null}
                  <ChevronDown className="h-4 w-4 text-text-tertiary" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-72">
                {(tasks ?? []).length === 0 ? (
                  <div className="px-2 py-3 text-center text-[12px] text-text-tertiary">
                    No active tasks. Create one first.
                  </div>
                ) : (
                  (tasks ?? []).slice(0, 30).map((t) => (
                    <DropdownMenuItem
                      key={t.id}
                      onSelect={() => setActiveTaskId(t.id)}
                      className="flex items-center justify-between"
                    >
                      <span className="flex items-center gap-2 truncate">
                        {t.subject ? (
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ background: t.subject.color }}
                          />
                        ) : null}
                        <span className="truncate">{t.title}</span>
                      </span>
                      {t.id === activeTaskId ? (
                        <span className="text-[10px] font-semibold uppercase text-primary-600">
                          Active
                        </span>
                      ) : null}
                    </DropdownMenuItem>
                  ))
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <div className="relative mx-auto" style={{ width: RING_SIZE, height: RING_SIZE }}>
            <svg width={RING_SIZE} height={RING_SIZE} className="-rotate-90">
              <circle
                cx={RING_SIZE / 2}
                cy={RING_SIZE / 2}
                r={RING_RADIUS}
                stroke="var(--bg-subtle, #F1F3F5)"
                strokeWidth={RING_STROKE}
                fill="none"
              />
              <circle
                cx={RING_SIZE / 2}
                cy={RING_SIZE / 2}
                r={RING_RADIUS}
                stroke={accent}
                strokeWidth={RING_STROKE}
                strokeLinecap="round"
                fill="none"
                strokeDasharray={CIRCUMFERENCE}
                strokeDashoffset={CIRCUMFERENCE * (1 - progress)}
                style={{ transition: 'stroke-dashoffset 1s linear' }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="font-mono text-[52px] font-extrabold leading-none text-text-primary">
                {pad(minutes)}:{pad(seconds)}
              </div>
              <div className="mt-2 text-[12px] uppercase tracking-wide text-text-tertiary">
                {status}
              </div>
            </div>
          </div>

          <div className="mt-8 flex items-center justify-center gap-4">
            <Button
              variant="ghost"
              onClick={handleReset}
              aria-label="Reset timer"
              className="h-10 w-10 rounded-full p-0"
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
            <button
              type="button"
              onClick={handlePlayPause}
              disabled={!activeTaskId}
              aria-label={running ? 'Pause' : 'Start'}
              className="flex h-[60px] w-[60px] items-center justify-center rounded-full text-white transition-transform hover:scale-105 disabled:cursor-not-allowed disabled:opacity-40"
              style={{ background: accent }}
            >
              {running ? <Pause className="h-6 w-6" /> : <Play className="ml-1 h-6 w-6" />}
            </button>
            <div className="h-10 w-10" />
          </div>
        </div>

        <aside className="rounded-xl border border-border-default bg-bg-surface">
          <header className="flex items-center justify-between border-b border-border-default px-4 py-3">
            <h3 className="text-[14px] font-bold text-text-primary">Today's sessions</h3>
            <span className="text-[11px] font-semibold text-text-secondary">
              {today?.length ?? 0}
            </span>
          </header>
          <div>
            {todayLoading ? (
              <div className="space-y-2 p-4">
                <Skeleton className="h-12 rounded-lg" />
                <Skeleton className="h-12 rounded-lg" />
              </div>
            ) : (today?.length ?? 0) === 0 ? (
              <div className="flex flex-col items-center gap-2 p-6 text-center text-text-tertiary">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-bg-subtle">
                  <TimerIcon className="h-5 w-5" />
                </div>
                <p className="text-[12px]">No sessions logged yet today.</p>
              </div>
            ) : (
              <ul className="divide-y divide-border-default">
                {today!.map((p: PomodoroSession) => {
                  const color = p.task?.subject?.color ?? '#94A3B8'
                  return (
                    <li key={p.id} className="flex items-center gap-3 px-4 py-2.5">
                      <div
                        className="flex h-8 w-8 items-center justify-center rounded-[8px]"
                        style={{ background: `${color}1A`, color }}
                      >
                        <TimerIcon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[13px] font-semibold text-text-primary">
                          {p.task?.title ?? 'Untitled task'}
                        </div>
                        <div className="font-mono text-[11px] text-text-tertiary">
                          {formatTime(p.started_at)} · {p.duration_minutes} min
                        </div>
                      </div>
                      {p.task?.subject ? <SubjectBadge subject={p.task.subject} /> : null}
                      <button
                        type="button"
                        aria-label="Delete session"
                        onClick={() => deletePomodoro.mutate(p.id)}
                        className="rounded-md p-1 text-text-tertiary hover:bg-danger-bg hover:text-danger-text"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
          <footer className="flex items-center justify-between border-t border-border-default bg-bg-subtle px-4 py-2.5 text-[12px]">
            <span className="text-text-secondary">Total today</span>
            <span className="font-mono font-semibold text-text-primary">{todayMinutes} min</span>
          </footer>
        </aside>
      </div>
    </div>
  )
}
