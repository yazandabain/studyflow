import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, BookOpen, Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import axios from 'axios'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { SubjectFormDialog } from '@/components/subjects/subject-form-dialog'
import { TaskRow } from '@/components/tasks/task-row'
import { TaskDetailModal } from '@/components/tasks/task-detail-modal'
import {
  useDeleteSubject,
  useSubject,
  useUpdateSubject,
} from '@/hooks/use-subjects'
import { useCreateTask, useTasks } from '@/hooks/use-tasks'
import { cn } from '@/lib/utils'
import { PRIORITY_COLORS, PRIORITY_LABELS, type Priority, type Task } from '@/types'

export default function SubjectDetailPage() {
  const { id } = useParams<{ id: string }>()
  const numericId = id ? Number(id) : undefined
  const navigate = useNavigate()

  const { data: subject, isLoading, isError, error } = useSubject(numericId)
  const updateSubject = useUpdateSubject(numericId ?? 0)
  const deleteSubject = useDeleteSubject()

  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [activeTaskId, setActiveTaskId] = useState<number | null>(null)
  const [completion, setCompletion] = useState<'active' | 'completed' | 'all'>('active')
  const [priority, setPriority] = useState<'all' | Priority>('all')
  const [newTaskTitle, setNewTaskTitle] = useState('')

  const { data: subjectTasks, isLoading: tasksLoading } = useTasks(
    numericId ? { subject_id: numericId } : undefined,
  )
  const { data: weekTasks } = useTasks(
    numericId ? { subject_id: numericId, list: 'this_week' } : undefined,
  )
  const createTask = useCreateTask()

  const visibleTasks = useMemo(() => {
    if (!subjectTasks) return []
    return subjectTasks.filter((t) => {
      if (completion === 'active' && t.completed) return false
      if (completion === 'completed' && !t.completed) return false
      if (priority !== 'all' && t.priority !== priority) return false
      return true
    })
  }, [subjectTasks, completion, priority])

  const completedCount = useMemo(
    () => (subjectTasks ?? []).filter((t) => t.completed).length,
    [subjectTasks],
  )
  const completionPct =
    (subjectTasks?.length ?? 0) > 0
      ? Math.round((completedCount / subjectTasks!.length) * 100)
      : 0
  const dueThisWeek = weekTasks?.length ?? 0

  async function handleQuickAdd(e: FormEvent) {
    e.preventDefault()
    if (!newTaskTitle.trim() || !numericId) return
    await createTask.mutateAsync({
      title: newTaskTitle.trim(),
      subject_id: numericId,
    })
    setNewTaskTitle('')
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-32 rounded-xl" />
        <Skeleton className="h-12 rounded-lg" />
      </div>
    )
  }

  if (isError) {
    const status = axios.isAxiosError(error) ? error.response?.status : undefined
    const msg =
      status === 404
        ? 'Subject not found.'
        : status === 403
          ? "You don't have access to this subject."
          : 'Failed to load subject.'
    return (
      <div className="space-y-4">
        <Link
          to="/subjects"
          className="inline-flex items-center gap-1 text-[12px] font-semibold text-text-secondary hover:text-text-primary"
        >
          <ArrowLeft className="h-4 w-4" /> Back to subjects
        </Link>
        <div className="rounded-md border border-danger-border bg-danger-bg px-3 py-2 text-[13px] text-danger-text">
          {msg}
        </div>
      </div>
    )
  }

  if (!subject) return null

  const taskCount = subject.tasks_count ?? 0

  async function handleDelete() {
    if (!subject) return
    try {
      await deleteSubject.mutateAsync(subject.id)
      setDeleteOpen(false)
      navigate('/subjects')
    } catch {
    }
  }

  return (
    <div className="space-y-6">
      <Link
        to="/subjects"
        className="inline-flex items-center gap-1 text-[12px] font-semibold text-text-secondary hover:text-text-primary"
      >
        <ArrowLeft className="h-4 w-4" /> Back to subjects
      </Link>

      <div
        className="rounded-xl border border-l-4 border-border-default bg-bg-surface p-[20px_24px]"
        style={{ borderLeftColor: subject.color }}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div
              className="flex h-11 w-11 items-center justify-center rounded-[10px]"
              style={{ background: `${subject.color}1A`, color: subject.color }}
            >
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-[20px] font-extrabold tracking-tight text-text-primary">
                  {subject.name}
                </h2>
                <span className="rounded-full border border-success-border bg-success-bg px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-success-text">
                  Active
                </span>
              </div>
              <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-text-secondary">
                <span>{taskCount} {taskCount === 1 ? 'task' : 'tasks'}</span>
                <span>{completionPct}% complete</span>
                {dueThisWeek > 0 ? <span>{dueThisWeek} due this week</span> : null}
                <span>Created {new Date(subject.created_at).toLocaleDateString()}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={() => setEditOpen(true)} className="h-9">
              <Pencil className="h-4 w-4" /> Edit
            </Button>
            <Button
              variant="ghost"
              onClick={() => setDeleteOpen(true)}
              className="h-9 text-danger-text hover:bg-danger-bg"
            >
              <Trash2 className="h-4 w-4" /> Delete
            </Button>
          </div>
        </div>
      </div>

      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[14px] font-bold tracking-tight text-text-primary">Tasks</h3>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex gap-1">
              {(['active', 'completed', 'all'] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCompletion(c)}
                  className={cn(
                    'rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize transition-colors',
                    completion === c
                      ? 'border-primary-600 bg-primary-50 text-primary-600'
                      : 'border-border-default bg-bg-subtle text-text-secondary hover:border-border-strong',
                  )}
                >
                  {c}
                </button>
              ))}
            </div>
            <div className="flex gap-1">
              {(['all', 1, 2, 3] as const).map((p) => {
                const label = p === 'all' ? 'All priority' : PRIORITY_LABELS[p]
                const active = priority === p
                return (
                  <button
                    key={String(p)}
                    type="button"
                    onClick={() => setPriority(p)}
                    className={cn(
                      'rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors',
                      active && p !== 'all'
                        ? 'border-current font-semibold'
                        : active
                          ? 'border-primary-600 bg-primary-50 text-primary-600'
                          : 'border-border-default bg-bg-subtle text-text-secondary hover:border-border-strong',
                    )}
                    style={active && p !== 'all' ? { color: PRIORITY_COLORS[p], background: `${PRIORITY_COLORS[p]}18`, borderColor: PRIORITY_COLORS[p] } : undefined}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
            <span className="text-[11px] font-semibold uppercase tracking-wide text-text-tertiary">
              {visibleTasks.length} shown
            </span>
          </div>
        </div>
        {tasksLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-12 rounded-lg" />
            ))}
          </div>
        ) : visibleTasks.length === 0 && (subjectTasks?.length ?? 0) === 0 ? (
          <div className="rounded-xl border border-dashed border-border-strong p-8 text-center text-[13px] text-text-secondary">
            No tasks for this subject yet.
          </div>
        ) : visibleTasks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border-strong p-6 text-center text-[13px] text-text-secondary">
            No tasks match the current filters.
          </div>
        ) : (
          <div className="space-y-2">
            {visibleTasks.map((t: Task) => (
              <TaskRow key={t.id} task={t} onClick={(task) => setActiveTaskId(task.id)} />
            ))}
          </div>
        )}
        <form
          onSubmit={(e) => void handleQuickAdd(e)}
          className="mt-3 flex items-center gap-2 rounded-lg border border-border-default bg-bg-surface px-3 py-2"
        >
          <Plus className="h-4 w-4 shrink-0 text-text-tertiary" />
          <input
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
            placeholder={`Add task to ${subject.name}…`}
            className="flex-1 bg-transparent text-[13px] outline-none placeholder:text-text-tertiary"
          />
          {newTaskTitle.trim() ? (
            <button
              type="submit"
              disabled={createTask.isPending}
              className="rounded-md bg-primary-600 px-3 py-1 text-[12px] font-semibold text-white hover:bg-primary-700 disabled:opacity-60"
            >
              {createTask.isPending ? 'Adding…' : 'Add'}
            </button>
          ) : null}
        </form>
      </div>

      <TaskDetailModal
        taskId={activeTaskId}
        open={activeTaskId !== null}
        onOpenChange={(o) => !o && setActiveTaskId(null)}
      />

      <SubjectFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        subject={subject}
        title="Edit subject"
        onSubmit={(input) => updateSubject.mutateAsync(input)}
      />

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="max-w-[440px]">
          <DialogHeader>
            <DialogTitle>Delete subject?</DialogTitle>
          </DialogHeader>
          <p className="text-[13px] text-text-secondary">
            <strong className="font-semibold text-text-primary">{subject.name}</strong> will be
            removed. Its {taskCount} {taskCount === 1 ? 'task is' : 'tasks are'} not deleted —
            {taskCount > 0 ? ' they move back to the Inbox.' : ' there are none.'}
          </p>
          <div className="rounded-md border border-danger-border bg-danger-bg px-3 py-2 text-[12px] text-danger-text">
            This action cannot be undone.
          </div>
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => setDeleteOpen(false)}
              disabled={deleteSubject.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => void handleDelete()}
              disabled={deleteSubject.isPending}
            >
              {deleteSubject.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Deleting…
                </>
              ) : (
                'Delete subject'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
