import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { TagFilter } from '@/components/tags/tag-filter'
import { TaskRow } from '@/components/tasks/task-row'
import { TaskDetailModal } from '@/components/tasks/task-detail-modal'
import { useSubjects } from '@/hooks/use-subjects'
import { useTasks, type TaskFilters } from '@/hooks/use-tasks'
import { cn } from '@/lib/utils'
import { Plus } from 'lucide-react'
import {
  PRIORITY_LABELS,
  type Priority,
  type SmartList,
  type Task,
} from '@/types'

type CompletionFilter = 'active' | 'completed' | 'all'

const LIST_OPTIONS: Array<{ key: 'all' | SmartList; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'inbox', label: 'Inbox' },
  { key: 'today', label: 'Today' },
  { key: 'this_week', label: 'This week' },
]

const PRIORITIES: Array<'all' | Priority> = ['all', 1, 2, 3]

export default function TasksPage() {
  const { data: subjects = [] } = useSubjects()
  const [searchParams, setSearchParams] = useSearchParams()
  const [list, setList] = useState<'all' | SmartList>('all')
  const [completion, setCompletion] = useState<CompletionFilter>('active')
  const [subjectFilter, setSubjectFilter] = useState<number[]>([])
  const [priority, setPriority] = useState<'all' | Priority>('all')
  const [tagIds, setTagIds] = useState<number[]>([])
  const [search, setSearch] = useState(() => searchParams.get('search') ?? '')
  const [activeId, setActiveId] = useState<number | null>(null)
  const [createOpen, setCreateOpen] = useState(false)

  useEffect(() => {
    const q = searchParams.get('search') ?? ''
    if (q !== search) setSearch(q)
  }, [searchParams])

  const filters: TaskFilters = useMemo(() => {
    const f: TaskFilters = {}
    if (list !== 'all') f.list = list
    if (priority !== 'all') f.priority = priority
    if (subjectFilter.length === 1) f.subject_id = subjectFilter[0]
    if (completion !== 'all') f.completed = completion === 'completed'
    if (tagIds.length > 0) f.tag_ids = tagIds
    if (search.trim()) f.search = search.trim()
    return f
  }, [list, priority, subjectFilter, completion, tagIds, search])

  const { data: tasks, isLoading } = useTasks(filters)

  const visibleTasks = useMemo(() => {
    if (!tasks) return []
    if (subjectFilter.length <= 1) return tasks
    return tasks.filter((t) => t.subject_id !== null && subjectFilter.includes(t.subject_id))
  }, [tasks, subjectFilter])

  const filtersActive =
    list !== 'all' ||
    completion !== 'active' ||
    subjectFilter.length > 0 ||
    priority !== 'all' ||
    tagIds.length > 0 ||
    search.trim().length > 0

  function clearFilters() {
    setList('all')
    setCompletion('active')
    setSubjectFilter([])
    setPriority('all')
    setTagIds([])
    setSearch('')
    if (searchParams.get('search')) {
      const next = new URLSearchParams(searchParams)
      next.delete('search')
      setSearchParams(next, { replace: true })
    }
  }

  function toggleSubject(id: number) {
    setSubjectFilter((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )
  }

  function openTask(task: Task) {
    setActiveId(task.id)
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <h2 className="text-[22px] font-extrabold tracking-tight text-text-primary">Tasks</h2>
          <span className="rounded-full bg-bg-subtle px-2 py-0.5 text-[11px] font-semibold text-text-secondary">
            {visibleTasks.length}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" onClick={() => setCreateOpen(true)} className="bg-primary-600 hover:bg-primary-700">
            <Plus className="h-4 w-4" />
            New Task
          </Button>
          <div className="flex gap-1.5">
            {(['active', 'completed', 'all'] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCompletion(c)}
              className={cn(
                'rounded-full border px-3 py-1 text-[12px] font-medium capitalize transition-colors',
                completion === c
                  ? 'border-primary-600 bg-primary-50 text-primary-600'
                  : 'border-border-default bg-bg-surface text-text-secondary hover:border-border-strong',
              )}
            >
              {c}
            </button>
          ))}
          </div>
        </div>
      </div>

      <div className="space-y-3 rounded-xl border border-border-default bg-bg-surface p-[12px_16px]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-text-tertiary">
            List
          </span>
          {LIST_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setList(opt.key)}
              className={cn(
                'rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors',
                list === opt.key
                  ? 'border-primary-600 bg-primary-50 text-primary-600'
                  : 'border-border-default bg-bg-subtle text-text-secondary hover:border-border-strong',
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {subjects.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[11px] font-semibold uppercase tracking-wide text-text-tertiary">
              Subject
            </span>
            {subjects.map((s) => {
              const active = subjectFilter.includes(s.id)
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => toggleSubject(s.id)}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors',
                    active
                      ? 'border-current'
                      : 'border-border-default bg-bg-subtle text-text-secondary hover:border-border-strong',
                  )}
                  style={
                    active
                      ? { color: s.color, background: `${s.color}1A`, borderColor: s.color }
                      : undefined
                  }
                >
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: s.color }} />
                  {s.name}
                </button>
              )
            })}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] font-semibold uppercase tracking-wide text-text-tertiary">
            Priority
          </span>
          {PRIORITIES.map((p) => {
            const label = p === 'all' ? 'All' : PRIORITY_LABELS[p]
            const active = priority === p
            return (
              <button
                key={String(p)}
                type="button"
                onClick={() => setPriority(p)}
                className={cn(
                  'rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors',
                  active
                    ? 'border-primary-600 bg-primary-50 text-primary-600'
                    : 'border-border-default bg-bg-subtle text-text-secondary hover:border-border-strong',
                )}
              >
                {label}
              </button>
            )
          })}
        </div>

        <TagFilter selectedIds={tagIds} onChange={setTagIds} />

        <div className="flex items-center gap-2">
          <Input
            placeholder="Search tasks by title…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9 max-w-sm text-[13px]"
          />
          {filtersActive ? (
            <button
              type="button"
              onClick={clearFilters}
              className="text-[12px] font-medium text-text-tertiary hover:text-danger-text"
            >
              Clear filters
            </button>
          ) : null}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-12 rounded-lg" />
          ))}
        </div>
      ) : visibleTasks.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border-strong p-10 text-center text-[13px] text-text-secondary">
          No tasks match the current filters.
        </div>
      ) : (
        <div className="space-y-2">
          {visibleTasks.map((task) => (
            <TaskRow key={task.id} task={task} onClick={openTask} />
          ))}
        </div>
      )}

      <TaskDetailModal
        taskId={activeId}
        open={activeId !== null}
        onOpenChange={(o) => !o && setActiveId(null)}
      />
      <TaskDetailModal
        taskId={null}
        open={createOpen}
        onOpenChange={(o) => !o && setCreateOpen(false)}
      />
    </div>
  )
}
