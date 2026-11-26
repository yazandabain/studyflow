import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, GripVertical } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from '@/components/ui/toaster'
import { MonthGrid } from '@/components/calendar/month-grid'
import { WeekGrid } from '@/components/calendar/week-grid'
import { useTasks } from '@/hooks/use-tasks'
import { useSubjects } from '@/hooks/use-subjects'
import {
  useCreateStudySession,
  useDeleteStudySession,
  useStudySessions,
  useUpdateStudySession,
} from '@/hooks/use-study-sessions'
import {
  addDays,
  addMonths,
  endOfIsoWeek,
  formatShortMonthDay,
  startOfIsoWeek,
} from '@/lib/dates'

type CalendarView = 'monthly' | 'weekly'

export default function CalendarPage() {
  const [view, setView] = useState<CalendarView>('weekly')
  const [anchor, setAnchor] = useState<Date>(() => new Date())

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[22px] font-extrabold tracking-tight text-text-primary">Calendar</h2>
          <p className="mt-1 text-[13px] text-text-secondary">
            {view === 'weekly'
              ? 'Drag tasks from the panel onto the calendar to schedule study sessions.'
              : 'Tasks plotted by due date for long-term planning.'}
          </p>
        </div>
        <Tabs value={view} onValueChange={(v) => setView(v as CalendarView)}>
          <TabsList>
            <TabsTrigger value="monthly">Monthly</TabsTrigger>
            <TabsTrigger value="weekly">Weekly</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {view === 'weekly' ? (
        <WeeklyView anchor={anchor} setAnchor={setAnchor} />
      ) : (
        <MonthlyView anchor={anchor} setAnchor={setAnchor} />
      )}
    </div>
  )
}

function WeeklyView({
  anchor,
  setAnchor,
}: {
  anchor: Date
  setAnchor: (d: Date) => void
}) {
  const weekStart = useMemo(() => startOfIsoWeek(anchor), [anchor])
  const weekEnd = useMemo(() => endOfIsoWeek(anchor), [anchor])
  const { data: sessions = [] } = useStudySessions({
    from: weekStart.toISOString(),
    to: weekEnd.toISOString(),
  })
  const { data: allSessionsGlobal = [] } = useStudySessions()
  const { data: allTasks = [] } = useTasks()
  const create = useCreateStudySession()
  const update = useUpdateStudySession()
  const remove = useDeleteStudySession()

  const scheduledTaskIds = useMemo(() => {
    const ids = new Set<number>()
    for (const s of allSessionsGlobal) ids.add(s.task_id)
    return ids
  }, [allSessionsGlobal])

  const unscheduledTasks = useMemo(() => {
    return allTasks
      .filter((t) => !t.completed && !scheduledTaskIds.has(t.id))
      .slice()
      .sort((a, b) => {
        if (!!a.subject_id !== !!b.subject_id) return a.subject_id ? 1 : -1
        return a.title.localeCompare(b.title)
      })
      .slice(0, 30)
  }, [allTasks, scheduledTaskIds])

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setAnchor(addDays(weekStart, -7))}
          aria-label="Previous week"
          className="flex h-8 w-8 items-center justify-center rounded-md border border-border-default bg-bg-surface hover:bg-bg-hover"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <h3 className="text-[16px] font-bold tracking-tight text-text-primary">
          Week of {formatShortMonthDay(weekStart)} – {formatShortMonthDay(weekEnd)}
        </h3>
        <button
          type="button"
          onClick={() => setAnchor(addDays(weekStart, 7))}
          aria-label="Next week"
          className="flex h-8 w-8 items-center justify-center rounded-md border border-border-default bg-bg-surface hover:bg-bg-hover"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
        <Button variant="secondary" size="sm" onClick={() => setAnchor(new Date())}>
          Today
        </Button>
        <div className="flex-1" />
        <div className="hidden items-center gap-1.5 rounded-md border border-primary-100 bg-primary-50 px-2.5 py-1 text-[12px] text-text-secondary md:flex">
          <GripVertical className="h-3.5 w-3.5 text-primary-600" />
          Drag tasks from the panel onto the calendar
        </div>
      </div>

      <WeekGrid
        weekStart={weekStart}
        sessions={sessions}
        unscheduledTasks={unscheduledTasks}
        onCreateSession={({ taskId, start, end }) => {
          create.mutate(
            { task_id: taskId, start_time: start.toISOString(), end_time: end.toISOString() },
            {
              onError: (err) =>
                toast.error('Could not create session', {
                  description: errorMessage(err) ?? 'Reverting changes.',
                }),
            },
          )
        }}
        onRescheduleSession={(id, start, end) => {
          update.mutate(
            { id, input: { start_time: start.toISOString(), end_time: end.toISOString() } },
            {
              onError: (err) =>
                toast.error('Could not reschedule', {
                  description: errorMessage(err) ?? 'Reverting changes.',
                }),
            },
          )
        }}
        onDeleteSession={(id) => remove.mutate(id)}
        onToggleCompleted={(id, completed) =>
          update.mutate({ id, input: { completed } })
        }
      />
    </div>
  )
}

function errorMessage(err: unknown): string | undefined {
  if (typeof err === 'object' && err && 'response' in err) {
    const r = (err as { response?: { data?: { message?: string } } }).response
    return r?.data?.message
  }
  return undefined
}

function MonthlyView({
  anchor,
  setAnchor,
}: {
  anchor: Date
  setAnchor: (d: Date) => void
}) {
  const monthName = anchor.toLocaleString(undefined, { month: 'long', year: 'numeric' })
  const { data: subjects = [] } = useSubjects()
  return (
    <div className="flex flex-1 flex-col gap-3">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setAnchor(addMonths(anchor, -1))}
          aria-label="Previous month"
          className="flex h-8 w-8 items-center justify-center rounded-md border border-border-default bg-bg-surface hover:bg-bg-hover"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <h3 className="min-w-[180px] text-[18px] font-extrabold tracking-tight text-text-primary">
          {monthName}
        </h3>
        <button
          type="button"
          onClick={() => setAnchor(addMonths(anchor, 1))}
          aria-label="Next month"
          className="flex h-8 w-8 items-center justify-center rounded-md border border-border-default bg-bg-surface hover:bg-bg-hover"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
        <Button variant="secondary" size="sm" onClick={() => setAnchor(new Date())}>
          Today
        </Button>
      </div>
      {subjects.length > 0 ? (
        <div className="flex flex-wrap items-center gap-3">
          {subjects.map((s) => (
            <span key={s.id} className="flex items-center gap-1.5 text-[11px] font-medium text-text-secondary">
              <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: s.color }} />
              {s.name}
            </span>
          ))}
        </div>
      ) : null}
      <MonthGrid anchor={anchor} />
    </div>
  )
}
