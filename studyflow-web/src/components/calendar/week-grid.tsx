import { useMemo, useReducer, useRef } from 'react'
import {
  DndContext,
  type DragEndEvent,
  type DragMoveEvent,
  type DragStartEvent,
  DragOverlay,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { MoreHorizontal, Trash2 } from 'lucide-react'

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  addDays,
  dayWithMinutes,
  diffMinutes,
  minutesSinceStartOfDay,
  sameLocalDay,
  snapTo30,
} from '@/lib/dates'

import { cn } from '@/lib/utils'
import type { StudySession, Task } from '@/types'

const HOUR_HEIGHT = 64 // px
const HEADER_HEIGHT = 52 // sticky day-headers row height (px)
const DAY_START_HOUR = 7
const DAY_END_HOUR = 22
const HOURS = Array.from({ length: DAY_END_HOUR - DAY_START_HOUR + 1 }, (_, i) => DAY_START_HOUR + i)
const TIME_COL_PX = 56
const DEFAULT_NEW_DURATION = 60 // minutes (§6.4)

type DropPreview =
  | null
  | {
      kind: 'create' | 'reschedule'
      dayIdx: number
      day: Date
      startMin: number
      durationMin: number
      color: string
      title: string
    }

interface DragData {
  kind: 'task' | 'session'
  task?: Task
  session?: StudySession
  initialStartMin?: number
  durationMin?: number
}

export interface WeekGridProps {
  weekStart: Date
  sessions: StudySession[]
  onCreateSession: (input: { taskId: number; start: Date; end: Date }) => void
  onRescheduleSession: (id: number, start: Date, end: Date) => void
  onDeleteSession: (id: number) => void
  onToggleCompleted: (id: number, completed: boolean) => void
  unscheduledTasks: Task[]
}

function formatHM(date: Date): string {
  return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`
}

function TaskCard({ task }: { task: Task }) {
  const color = task.subject?.color ?? '#94A3B8'
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `task:${task.id}`,
    data: { kind: 'task', task } as DragData,
  })
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      className={cn(
        'mb-1 cursor-grab select-none rounded-md border p-2 transition-opacity active:cursor-grabbing',
        isDragging && 'opacity-30',
      )}
      style={{ background: `${color}14`, borderColor: `${color}38` }}
    >
      <div className="flex items-center gap-1.5">
        <span
          className="h-1.5 w-1.5 shrink-0 rounded-full"
          style={{ background: task.priority === 1 ? '#EF4444' : task.priority === 2 ? '#F59E0B' : '#94A3B8' }}
        />
        <span className="truncate text-[12px] font-semibold text-text-primary">{task.title}</span>
      </div>
      <span className="block truncate text-[10px] font-semibold" style={{ color }}>
        {task.subject?.name ?? 'Inbox'}
      </span>
    </div>
  )
}

function SessionBlock({
  session,
  topPx,
  heightPx,
  leftPct,
  widthPct,
  onDelete,
  onToggleCompleted,
  isDragging,
}: {
  session: StudySession
  topPx: number
  heightPx: number
  leftPct: number
  widthPct: number
  onDelete: () => void
  onToggleCompleted: () => void
  isDragging: boolean
}) {
  const start = new Date(session.start_time)
  const end = new Date(session.end_time)
  const color = session.task?.subject?.color ?? '#94A3B8'
  const isOptimistic = session.id < 0

  const { attributes, listeners, setNodeRef } = useDraggable({
    id: `session:${session.id}`,
    data: {
      kind: 'session',
      session,
      initialStartMin: minutesSinceStartOfDay(start),
      durationMin: diffMinutes(start, end),
    } as DragData,
    disabled: isOptimistic,
  })

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'absolute z-[2] cursor-grab select-none overflow-hidden rounded-md px-2 py-1.5 shadow-sm transition-opacity active:cursor-grabbing',
        isDragging && 'opacity-30',
        isOptimistic && 'opacity-70',
      )}
      style={{
        top: topPx,
        height: heightPx,
        left: `calc(${TIME_COL_PX}px + (100% - ${TIME_COL_PX}px) * ${leftPct / 100} + 4px)`,
        width: `calc((100% - ${TIME_COL_PX}px) * ${widthPct / 100} - 8px)`,
        background: `${color}1f`,
        border: `1.5px solid ${color}55`,
        borderLeft: `3px solid ${color}`,
      }}
      {...attributes}
      {...listeners}
    >
      <div className="flex items-start justify-between gap-1">
        <div className="min-w-0 flex-1">
          <div
            className={cn(
              'truncate text-[11px] font-bold',
              session.completed && 'line-through opacity-60',
            )}
            style={{ color }}
          >
            {session.task?.title ?? 'Untitled task'}
          </div>
          <div className="text-[10px] text-text-secondary">
            {formatHM(start)} – {formatHM(end)}
          </div>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            className="rounded p-0.5 opacity-60 hover:bg-white/40"
            style={{ color }}
            aria-label="Session menu"
          >
            <MoreHorizontal className="h-3 w-3" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={onToggleCompleted}>
              {session.completed ? 'Mark incomplete' : 'Mark completed'}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onDelete} className="text-danger-text">
              <Trash2 className="h-3.5 w-3.5" />
              Delete session
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  )
}

function DayColumn({
  dayIndex,
  day,
  isToday,
}: {
  dayIndex: number
  day: Date
  isToday: boolean
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `day:${dayIndex}`,
    data: { kind: 'day', day, dayIndex },
  })

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'relative border-l border-border-default',
        isOver && 'bg-primary-50',
      )}
      style={{
        height: HOURS.length * HOUR_HEIGHT,
        background: isOver
          ? undefined
          : isToday
            ? 'rgba(37,99,235,0.025)'
            : undefined,
      }}
    >
      {HOURS.map((_, i) => (
        <div
          key={i}
          className="absolute left-0 right-0 border-b border-border-default"
          style={{ top: i * HOUR_HEIGHT, height: HOUR_HEIGHT }}
        />
      ))}
    </div>
  )
}

export function WeekGrid({
  weekStart,
  sessions,
  onCreateSession,
  onRescheduleSession,
  onDeleteSession,
  onToggleCompleted,
  unscheduledTasks,
}: WeekGridProps) {
  const days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart],
  )

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }))

  const gridRef = useRef<HTMLDivElement | null>(null)
  const dragRef = useRef<{
    activeId: string | null
    data: DragData | null
    preview: DropPreview
  }>({ activeId: null, data: null, preview: null })

  const [, forceRender] = useFlash()

  function dropFromPointer(event: DragMoveEvent | DragEndEvent): DropPreview {
    const grid = gridRef.current
    if (!grid) return null
    const rect = grid.getBoundingClientRect()
    const cursorEvent = event.activatorEvent as PointerEvent
    const startX = cursorEvent.clientX
    const startY = cursorEvent.clientY
    const x = startX + event.delta.x - rect.left + grid.scrollLeft
    const y = startY + event.delta.y - rect.top - HEADER_HEIGHT + grid.scrollTop
    const colWidthPx = (grid.scrollWidth - TIME_COL_PX) / 7
    const dayIdx = Math.floor((x - TIME_COL_PX) / colWidthPx)
    if (dayIdx < 0 || dayIdx > 6) return null
    if (y < 0) return null

    const data = dragRef.current.data
    if (!data) return null

    const day = days[dayIdx]

    if (data.kind === 'task') {
      const minutesFromTop = (y / HOUR_HEIGHT) * 60
      const startMin = Math.max(
        DAY_START_HOUR * 60,
        Math.min((DAY_END_HOUR + 1) * 60 - DEFAULT_NEW_DURATION, snapTo30(minutesFromTop + DAY_START_HOUR * 60)),
      )
      return {
        kind: 'create',
        dayIdx,
        day,
        startMin,
        durationMin: DEFAULT_NEW_DURATION,
        color: data.task!.subject?.color ?? '#94A3B8',
        title: data.task!.title,
      }
    }

    const duration = data.durationMin ?? 60
    const minutesFromTop = (y / HOUR_HEIGHT) * 60
    const startMin = Math.max(
      DAY_START_HOUR * 60,
      Math.min(
        (DAY_END_HOUR + 1) * 60 - duration,
        snapTo30(minutesFromTop + DAY_START_HOUR * 60),
      ),
    )
    return {
      kind: 'reschedule',
      dayIdx,
      day,
      startMin,
      durationMin: duration,
      color: data.session!.task?.subject?.color ?? '#94A3B8',
      title: data.session!.task?.title ?? 'Untitled task',
    }
  }

  function handleDragStart(event: DragStartEvent) {
    dragRef.current.activeId = String(event.active.id)
    dragRef.current.data = (event.active.data.current ?? null) as DragData | null
    dragRef.current.preview = null
    forceRender()
  }

  function handleDragMove(event: DragMoveEvent) {
    dragRef.current.preview = dropFromPointer(event)
    forceRender()
  }

  function handleDragEnd(event: DragEndEvent) {
    const preview = dropFromPointer(event)
    const data = dragRef.current.data
    dragRef.current.activeId = null
    dragRef.current.data = null
    dragRef.current.preview = null
    forceRender()
    if (!preview || !data) return
    const start = dayWithMinutes(preview.day, preview.startMin)
    const end = dayWithMinutes(preview.day, preview.startMin + preview.durationMin)
    if (data.kind === 'task') {
      onCreateSession({ taskId: data.task!.id, start, end })
    } else if (data.session && data.session.id > 0) {
      onRescheduleSession(data.session.id, start, end)
    }
  }

  const preview = dragRef.current.preview
  const draggingId = dragRef.current.activeId

  return (
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragMove={handleDragMove}
      onDragEnd={handleDragEnd}
      onDragCancel={() => {
        dragRef.current.activeId = null
        dragRef.current.data = null
        dragRef.current.preview = null
        forceRender()
      }}
    >
      <div className="flex min-h-0 flex-1 gap-0">
        <aside className="hidden w-[200px] shrink-0 flex-col overflow-hidden rounded-l-xl border border-r-0 border-border-default bg-bg-surface md:flex">
          <header className="border-b border-border-default bg-bg-subtle px-3.5 py-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-text-tertiary">
              Unscheduled
            </div>
            <p className="text-[12px] text-text-secondary">Drag onto calendar</p>
          </header>
          <div className="flex-1 overflow-y-auto p-2">
            {unscheduledTasks.length === 0 ? (
              <p className="px-2 py-3 text-[12px] text-text-tertiary">
                No tasks waiting to be scheduled.
              </p>
            ) : (
              unscheduledTasks.map((t) => <TaskCard key={t.id} task={t} />)
            )}
          </div>
        </aside>

        <div
          ref={gridRef}
          className="relative flex-1 overflow-auto rounded-xl border border-border-default bg-bg-surface md:rounded-l-none md:rounded-r-xl"
        >
          <div
            className="sticky top-0 z-10 grid border-b border-border-default bg-bg-surface"
            style={{ gridTemplateColumns: `${TIME_COL_PX}px repeat(7,1fr)`, minWidth: 720 }}
          >
            <div className="border-r border-border-default bg-bg-subtle" />
            {days.map((d, i) => {
              const isToday = sameLocalDay(d, new Date())
              return (
                <div
                  key={i}
                  className={cn(
                    'border-r border-border-default px-2 py-2 text-center last:border-r-0',
                    isToday ? 'bg-primary-50' : 'bg-bg-subtle',
                  )}
                >
                  <div
                    className={cn(
                      'mb-0.5 text-[10px] font-bold uppercase tracking-wider',
                      isToday ? 'text-primary-600' : 'text-text-tertiary',
                    )}
                  >
                    {d.toLocaleDateString(undefined, { weekday: 'short' })}
                  </div>
                  <div
                    className={cn(
                      'mx-auto inline-flex h-7 w-7 items-center justify-center rounded-full text-[14px]',
                      isToday
                        ? 'bg-primary-600 font-extrabold text-white'
                        : 'font-medium text-text-primary',
                    )}
                  >
                    {d.getDate()}
                  </div>
                </div>
              )
            })}
          </div>

          <div
            className="relative grid"
            style={{ gridTemplateColumns: `${TIME_COL_PX}px repeat(7,1fr)`, minWidth: 720 }}
          >
            <div className="border-r border-border-default bg-bg-subtle">
              {HOURS.map((h) => (
                <div
                  key={h}
                  className="px-2 py-1 text-right font-mono text-[10px] text-text-tertiary"
                  style={{ height: HOUR_HEIGHT }}
                >
                  {h}:00
                </div>
              ))}
            </div>
            {days.map((d, i) => (
              <DayColumn
                key={i}
                dayIndex={i}
                day={d}
                isToday={sameLocalDay(d, new Date())}
              />
            ))}

            {sessions.map((s) => {
              const start = new Date(s.start_time)
              const end = new Date(s.end_time)
              const dayIdx = days.findIndex((d) => sameLocalDay(d, start))
              if (dayIdx < 0) return null
              const startMin = minutesSinceStartOfDay(start)
              const dur = diffMinutes(start, end)
              const offsetMin = startMin - DAY_START_HOUR * 60
              if (dur <= 0) return null
              const top = (offsetMin / 60) * HOUR_HEIGHT
              const height = (dur / 60) * HOUR_HEIGHT - 4
              const colWidth = 100 / 7
              const isDragging = draggingId === `session:${s.id}`
              return (
                <SessionBlock
                  key={s.id}
                  session={s}
                  topPx={top + 2}
                  heightPx={height}
                  leftPct={dayIdx * colWidth}
                  widthPct={colWidth}
                  onDelete={() => onDeleteSession(s.id)}
                  onToggleCompleted={() => onToggleCompleted(s.id, !s.completed)}
                  isDragging={isDragging}
                />
              )
            })}

            {preview ? <PreviewBlock preview={preview} /> : null}
          </div>
        </div>
      </div>

      <DragOverlay dropAnimation={null}>
        {draggingId && dragRef.current.data?.kind === 'task' ? (
          <div
            className="rounded-md border-2 px-2 py-1.5 shadow-lg"
            style={{
              borderColor: dragRef.current.data.task!.subject?.color ?? '#94A3B8',
              background: `${dragRef.current.data.task!.subject?.color ?? '#94A3B8'}22`,
              transform: 'rotate(-1.5deg)',
              minWidth: 160,
            }}
          >
            <div
              className="text-[11px] font-bold"
              style={{ color: dragRef.current.data.task!.subject?.color ?? '#94A3B8' }}
            >
              {dragRef.current.data.task!.title}
            </div>
          </div>
        ) : draggingId && dragRef.current.data?.kind === 'session' ? (
          <div
            className="rounded-md px-2 py-1.5 shadow-lg"
            style={{
              background: `${dragRef.current.data.session!.task?.subject?.color ?? '#94A3B8'}1f`,
              border: `1.5px solid ${dragRef.current.data.session!.task?.subject?.color ?? '#94A3B8'}55`,
              borderLeft: `3px solid ${dragRef.current.data.session!.task?.subject?.color ?? '#94A3B8'}`,
              minWidth: 160,
              opacity: 0.92,
            }}
          >
            <div
              className="truncate text-[11px] font-bold"
              style={{ color: dragRef.current.data.session!.task?.subject?.color ?? '#94A3B8' }}
            >
              {dragRef.current.data.session!.task?.title ?? 'Untitled task'}
            </div>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  )
}

function PreviewBlock({ preview }: { preview: DropPreview }) {
  if (!preview) return null
  const { dayIdx } = preview
  if (dayIdx < 0 || dayIdx > 6) return null
  const offsetMin = preview.startMin - DAY_START_HOUR * 60
  if (offsetMin < 0) return null
  const top = (offsetMin / 60) * HOUR_HEIGHT
  const height = (preview.durationMin / 60) * HOUR_HEIGHT - 4
  const startLabel = `${Math.floor(preview.startMin / 60)
    .toString()
    .padStart(2, '0')}:${(preview.startMin % 60).toString().padStart(2, '0')}`
  const endTotal = preview.startMin + preview.durationMin
  const endLabel = `${Math.floor(endTotal / 60)
    .toString()
    .padStart(2, '0')}:${(endTotal % 60).toString().padStart(2, '0')}`

  return (
    <div
      className="pointer-events-none absolute z-[40] flex flex-col justify-center rounded-md px-2 text-center"
      style={{
        top: top + 2,
        height,
        left: `calc(${TIME_COL_PX}px + (100% - ${TIME_COL_PX}px) * ${dayIdx / 7} + 4px)`,
        width: `calc((100% - ${TIME_COL_PX}px) / 7 - 8px)`,
        background: `${preview.color}1a`,
        border: `2px dashed ${preview.color}b3`,
      }}
    >
      <span
        className="truncate text-[11px] font-bold"
        style={{ color: preview.color }}
      >
        {preview.title}
      </span>
      <span className="text-[10px] text-text-secondary">
        {startLabel} – {endLabel}
      </span>
    </div>
  )
}

function useFlash() {
  return useReducer((x: number) => x + 1, 0)
}
