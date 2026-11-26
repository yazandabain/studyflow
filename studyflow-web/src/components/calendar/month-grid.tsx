import { useMemo } from 'react'

import { useTasks } from '@/hooks/use-tasks'
import { addDays, sameLocalDay, startOfMonthGrid } from '@/lib/dates'
import { cn } from '@/lib/utils'
import type { Task } from '@/types'

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export function MonthGrid({ anchor }: { anchor: Date }) {
  const monthStart = useMemo(() => new Date(anchor.getFullYear(), anchor.getMonth(), 1), [anchor])
  const gridStart = useMemo(() => startOfMonthGrid(monthStart), [monthStart])
  const gridEnd = useMemo(() => addDays(gridStart, 41), [gridStart])

  const { data: tasks } = useTasks()

  const cells = useMemo(() => {
    return Array.from({ length: 42 }, (_, i) => addDays(gridStart, i))
  }, [gridStart])

  const tasksByDay = useMemo(() => {
    const out = new Map<string, Task[]>()
    for (const t of tasks ?? []) {
      if (!t.due_date) continue
      const d = new Date(t.due_date)
      if (d < gridStart || d > gridEnd) continue
      const key = d.toDateString()
      if (!out.has(key)) out.set(key, [])
      out.get(key)!.push(t)
    }
    return out
  }, [tasks, gridStart, gridEnd])

  const today = new Date()
  const weeks: Date[][] = []
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))

  return (
    <div className="overflow-hidden rounded-xl border border-border-default bg-bg-surface shadow-sm">
      <div className="grid grid-cols-7 border-b border-border-default bg-bg-subtle">
        {DAY_LABELS.map((d) => (
          <div
            key={d}
            className="px-3 py-2 text-center text-[11px] font-bold uppercase tracking-wider text-text-tertiary"
          >
            {d}
          </div>
        ))}
      </div>
      {weeks.map((week, wi) => (
        <div
          key={wi}
          className={cn(
            'grid grid-cols-7',
            wi < weeks.length - 1 && 'border-b border-border-default',
          )}
        >
          {week.map((day, ci) => {
            const inMonth = day.getMonth() === monthStart.getMonth()
            const isToday = sameLocalDay(day, today)
            const isWeekend = ci >= 5
            const dayTasks = tasksByDay.get(day.toDateString()) ?? []
            return (
              <div
                key={ci}
                className={cn(
                  'min-h-[100px] border-border-default px-2.5 py-2',
                  ci < 6 && 'border-r',
                  isToday
                    ? 'bg-primary-50'
                    : isWeekend && inMonth
                      ? 'bg-bg-subtle'
                      : 'bg-bg-surface',
                )}
              >
                <div
                  className={cn(
                    'mb-1 inline-flex h-6 w-6 items-center justify-center rounded-full text-[12px]',
                    isToday
                      ? 'bg-primary-600 font-bold text-white'
                      : inMonth
                        ? 'font-medium text-text-primary'
                        : 'font-light text-text-disabled',
                  )}
                >
                  {day.getDate()}
                </div>
                <div className="flex flex-col gap-1">
                  {dayTasks.slice(0, 3).map((t) => {
                    const color = t.subject?.color ?? '#94A3B8'
                    return (
                      <div
                        key={t.id}
                        className="truncate rounded-sm border px-1.5 py-0.5 text-[10px] font-semibold"
                        style={{
                          background: `${color}1a`,
                          borderColor: `${color}33`,
                          color,
                        }}
                        title={t.title}
                      >
                        {t.title}
                      </div>
                    )
                  })}
                  {dayTasks.length > 3 ? (
                    <div className="pl-1.5 text-[10px] text-text-tertiary">
                      +{dayTasks.length - 3} more
                    </div>
                  ) : null}
                </div>
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}
