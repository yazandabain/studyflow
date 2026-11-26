import { useEffect, useMemo, useState, type FormEvent } from 'react'
import axios from 'axios'
import { Loader2, Plus, Trash2, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { SubjectBadge } from '@/components/subjects/subject-badge'
import { TagSelector } from '@/components/tags/tag-selector'
import { useSubjects } from '@/hooks/use-subjects'
import {
  useAssignTaskTags,
  useRemoveTaskTag,
} from '@/hooks/use-tags'
import {
  useCreateSubtask,
  useCreateTask,
  useDeleteSubtask,
  useDeleteTask,
  useTask,
  useUpdateSubtask,
  useUpdateTask,
} from '@/hooks/use-tasks'
import { cn } from '@/lib/utils'
import { PRIORITY_COLORS, PRIORITY_LABELS, type Priority } from '@/types'

interface Props {
  taskId: number | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

function dateToInputValue(iso: string | null | undefined): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

function fieldError(err: unknown, field: string): string | undefined {
  if (axios.isAxiosError(err) && err.response?.status === 422) {
    const data = err.response.data as { errors?: Record<string, string[]> }
    return data.errors?.[field]?.[0]
  }
  return undefined
}

export function TaskDetailModal({ taskId, open, onOpenChange }: Props) {
  const isCreateMode = taskId === null && open
  const { data: task, isLoading } = useTask(open && taskId !== null ? taskId : undefined)
  const { data: subjects = [] } = useSubjects()
  const createTask = useCreateTask()
  const updateTask = useUpdateTask()
  const deleteTask = useDeleteTask()
  const assignTags = useAssignTaskTags()
  const removeTag = useRemoveTaskTag()
  const createSubtask = useCreateSubtask(taskId ?? 0)
  const updateSubtask = useUpdateSubtask(taskId ?? 0)
  const deleteSubtask = useDeleteSubtask(taskId ?? 0)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [subjectId, setSubjectId] = useState<string>('inbox')
  const [dueDate, setDueDate] = useState('')
  const [priority, setPriority] = useState<Priority | null>(null)
  const [errors, setErrors] = useState<Record<string, string | undefined>>({})
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    if (task && open) {
      setTitle(task.title)
      setDescription(task.description ?? '')
      setSubjectId(task.subject_id ? String(task.subject_id) : 'inbox')
      setDueDate(dateToInputValue(task.due_date))
      setPriority(task.priority)
      setErrors({})
      setNewSubtaskTitle('')
      setConfirmDelete(false)
    } else if (isCreateMode) {
      setTitle('')
      setDescription('')
      setSubjectId('inbox')
      setDueDate('')
      setPriority(null)
      setErrors({})
      setNewSubtaskTitle('')
      setConfirmDelete(false)
    }
  }, [task, open, isCreateMode])

  const subject = useMemo(
    () => subjects.find((s) => s.id === task?.subject_id) ?? task?.subject,
    [subjects, task],
  )
  const accentSubject = useMemo(() => {
    if (isCreateMode && subjectId !== 'inbox') return subjects.find((s) => s.id === Number(subjectId))
    return subject
  }, [isCreateMode, subjectId, subjects, subject])
  const accent = accentSubject?.color ?? '#2563EB'

  const dirty = useMemo(() => {
    if (isCreateMode) return title.trim().length > 0
    if (!task) return false
    const subjectChanged =
      (task.subject_id ?? 0) !== (subjectId === 'inbox' ? 0 : Number(subjectId))
    return (
      title !== task.title ||
      description !== (task.description ?? '') ||
      subjectChanged ||
      dueDate !== dateToInputValue(task.due_date) ||
      priority !== task.priority
    )
  }, [isCreateMode, task, title, description, subjectId, dueDate, priority])

  async function create() {
    setErrors({})
    if (!title.trim()) {
      setErrors({ title: 'Title is required' })
      return
    }
    try {
      await createTask.mutateAsync({
        title: title.trim(),
        description: description.trim() === '' ? null : description,
        subject_id: subjectId === 'inbox' ? null : Number(subjectId),
        due_date: dueDate || null,
        priority: priority ?? null,
      })
      onOpenChange(false)
    } catch (err) {
      setErrors({
        title: fieldError(err, 'title'),
        subject_id: fieldError(err, 'subject_id'),
        due_date: fieldError(err, 'due_date'),
        priority: fieldError(err, 'priority'),
        form: !axios.isAxiosError(err) || err.response?.status !== 422
          ? 'Failed to create task.'
          : undefined,
      })
    }
  }

  async function save() {
    if (!task) return
    setErrors({})
    if (!title.trim()) {
      setErrors({ title: 'Title is required' })
      return
    }
    try {
      await updateTask.mutateAsync({
        id: task.id,
        input: {
          title: title.trim(),
          description: description.trim() === '' ? null : description,
          subject_id: subjectId === 'inbox' ? null : Number(subjectId),
          due_date: dueDate || null,
          priority: priority ?? null,
        },
      })
      onOpenChange(false)
    } catch (err) {
      setErrors({
        title: fieldError(err, 'title'),
        subject_id: fieldError(err, 'subject_id'),
        due_date: fieldError(err, 'due_date'),
        priority: fieldError(err, 'priority'),
        form: !axios.isAxiosError(err) || err.response?.status !== 422
          ? 'Failed to save task.'
          : undefined,
      })
    }
  }

  async function handleDelete() {
    if (!task) return
    try {
      await deleteTask.mutateAsync(task.id)
      onOpenChange(false)
    } catch {
      setErrors({ form: 'Failed to delete task.' })
    }
  }

  async function handleAddSubtask(e: FormEvent) {
    e.preventDefault()
    if (!newSubtaskTitle.trim() || !task) return
    try {
      await createSubtask.mutateAsync(newSubtaskTitle.trim())
      setNewSubtaskTitle('')
    } catch (err) {
      setErrors({ subtask: fieldError(err, 'title') ?? 'Failed to add subtask.' })
    }
  }

  async function handleTagsChange(nextIds: number[]) {
    if (!task) return
    const currentIds = (task.tags ?? []).map((t) => t.id)
    const toAdd = nextIds.filter((id) => !currentIds.includes(id))
    const toRemove = currentIds.filter((id) => !nextIds.includes(id))
    try {
      if (toAdd.length > 0) {
        await assignTags.mutateAsync({ taskId: task.id, tagIds: toAdd })
      }
      for (const tagId of toRemove) {
        await removeTag.mutateAsync({ taskId: task.id, tagId })
      }
    } catch (err) {
      setErrors({ tags: fieldError(err, 'tag_ids.0') ?? 'Failed to update tags.' })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        className="max-h-[92vh] w-[calc(100vw-1.5rem)] max-w-[580px] overflow-y-auto p-0 sm:rounded-2xl"
      >
        <DialogTitle className="sr-only">{isCreateMode ? 'New task' : 'Task details'}</DialogTitle>
        {!isCreateMode && (isLoading || !task) ? (
          <div className="flex items-center justify-center p-12 text-text-secondary">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Loading…
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between border-b border-border-default py-3 pl-5 pr-12">
              {isCreateMode ? (
                <span className="text-[12px] font-bold text-text-primary">New Task</span>
              ) : subject ? (
                <SubjectBadge subject={subject} />
              ) : (
                <span className="text-[11px] font-semibold uppercase tracking-wide text-text-tertiary">
                  Inbox
                </span>
              )}
              {!isCreateMode ? (
                <button
                  type="button"
                  aria-label="Delete task"
                  onClick={() => setConfirmDelete(true)}
                  className="rounded-md p-1 text-text-tertiary hover:bg-danger-bg hover:text-danger-text"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              ) : null}
            </div>

            <div className="space-y-4 px-5 py-4">
              {errors.form ? (
                <div className="rounded-md border border-danger-border bg-danger-bg px-3 py-2 text-[12px] text-danger-text">
                  {errors.form}
                </div>
              ) : null}

              <div>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Task title"
                  className={cn(
                    'w-full border-0 border-b-2 border-transparent bg-transparent px-0 py-1 text-[18px] font-bold tracking-tight text-text-primary focus:outline-none',
                    errors.title && 'border-b-danger-text',
                  )}
                  style={{
                    borderBottomColor: errors.title ? undefined : 'transparent',
                  }}
                  onFocus={(e) => {
                    if (!errors.title) e.currentTarget.style.borderBottomColor = accent
                  }}
                  onBlur={(e) => {
                    if (!errors.title) e.currentTarget.style.borderBottomColor = 'transparent'
                  }}
                  maxLength={255}
                />
                {errors.title ? (
                  <p className="mt-1 text-[11px] text-danger-text">{errors.title}</p>
                ) : null}
              </div>

              <Textarea
                rows={3}
                placeholder="Add a description…"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="text-[13px]"
              />

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-text-tertiary">
                    Subject
                  </label>
                  <Select value={subjectId} onValueChange={setSubjectId}>
                    <SelectTrigger className="h-9 text-[13px]">
                      <SelectValue placeholder="Inbox" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="inbox">Inbox (no subject)</SelectItem>
                      {subjects.map((s) => (
                        <SelectItem key={s.id} value={String(s.id)}>
                          {s.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.subject_id ? (
                    <p className="mt-1 text-[11px] text-danger-text">{errors.subject_id}</p>
                  ) : null}
                </div>
                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-text-tertiary">
                    Due date
                  </label>
                  <Input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="h-9 text-[13px]"
                  />
                  {errors.due_date ? (
                    <p className="mt-1 text-[11px] text-danger-text">{errors.due_date}</p>
                  ) : null}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-text-tertiary">
                  Priority
                </label>
                <div className="flex gap-2">
                  {([1, 2, 3] as const).map((p) => {
                    const active = priority === p
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPriority(active ? null : p)}
                        className={cn(
                          'flex flex-1 items-center justify-center gap-1.5 rounded-md border px-2 py-1.5 text-[12px] font-semibold transition',
                          active
                            ? 'border-current'
                            : 'border-border-default text-text-secondary hover:border-border-strong',
                        )}
                        style={
                          active
                            ? {
                                color: PRIORITY_COLORS[p],
                                background: `${PRIORITY_COLORS[p]}1A`,
                              }
                            : undefined
                        }
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ background: PRIORITY_COLORS[p] }}
                        />
                        {PRIORITY_LABELS[p]}
                      </button>
                    )
                  })}
                </div>
              </div>

              {!isCreateMode && task ? (
                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-text-tertiary">
                    Tags
                  </label>
                  <TagSelector
                    selectedIds={(task.tags ?? []).map((t) => t.id)}
                    onChange={handleTagsChange}
                    emptyHint="No tags assigned"
                  />
                  {errors.tags ? (
                    <p className="mt-1 text-[11px] text-danger-text">{errors.tags}</p>
                  ) : null}
                </div>
              ) : null}

              {!isCreateMode && task ? <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-text-tertiary">
                  Subtasks ({task.subtasks?.length ?? 0})
                </label>
                <div className="rounded-lg border border-border-default bg-bg-subtle">
                  {(task.subtasks ?? []).length === 0 ? (
                    <p className="px-3 py-3 text-center text-[12px] text-text-tertiary">
                      Break this task into smaller steps.
                    </p>
                  ) : (
                    <ul className="divide-y divide-border-default">
                      {(task.subtasks ?? []).map((subtask) => (
                        <li
                          key={subtask.id}
                          className="group flex items-center gap-2 px-3 py-2 text-[13px]"
                        >
                          <Checkbox
                            checked={subtask.completed}
                            onCheckedChange={(value) =>
                              updateSubtask.mutate({
                                id: subtask.id,
                                input: { completed: value === true },
                              })
                            }
                          />
                          <span
                            className={cn(
                              'flex-1',
                              subtask.completed ? 'text-text-tertiary line-through' : 'text-text-primary',
                            )}
                          >
                            {subtask.title}
                          </span>
                          <button
                            type="button"
                            aria-label={`Delete subtask ${subtask.title}`}
                            onClick={() => deleteSubtask.mutate(subtask.id)}
                            className="invisible rounded p-0.5 text-text-tertiary hover:text-danger-text group-hover:visible"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  <form onSubmit={handleAddSubtask} className="flex items-center gap-2 border-t border-border-default p-2">
                    <Plus className="h-4 w-4 text-text-tertiary" />
                    <input
                      value={newSubtaskTitle}
                      onChange={(e) => setNewSubtaskTitle(e.target.value)}
                      placeholder="Add subtask…"
                      maxLength={255}
                      className="flex-1 bg-transparent text-[13px] outline-none"
                    />
                    <Button
                      type="submit"
                      size="sm"
                      disabled={!newSubtaskTitle.trim() || createSubtask.isPending}
                      className="h-7 bg-primary-600 hover:bg-primary-700"
                    >
                      Add
                    </Button>
                  </form>
                  {errors.subtask ? (
                    <p className="px-3 pb-2 text-[11px] text-danger-text">{errors.subtask}</p>
                  ) : null}
                </div>
              </div> : null}
            </div>

            <div className="flex items-center justify-between border-t border-border-default bg-bg-subtle px-5 py-3">
              {!isCreateMode && task ? (
                <span className="text-[11px] text-text-tertiary">
                  Last updated {new Date(task.updated_at).toLocaleString()}
                </span>
              ) : <span />}
              <div className="flex items-center gap-2">
                <Button variant="ghost" onClick={() => onOpenChange(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={() => void (isCreateMode ? create() : save())}
                  disabled={!dirty || (isCreateMode ? createTask.isPending : updateTask.isPending)}
                  className="bg-primary-600 hover:bg-primary-700"
                >
                  {isCreateMode ? (
                    createTask.isPending ? (
                      <><Loader2 className="h-4 w-4 animate-spin" />Creating…</>
                    ) : 'Create task'
                  ) : updateTask.isPending ? (
                    <><Loader2 className="h-4 w-4 animate-spin" />Saving…</>
                  ) : 'Save'}
                </Button>
              </div>
            </div>
          </>
        )}

        {task ? <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
          <DialogContent className="max-w-[440px]">
            <DialogTitle className="text-[16px] font-bold tracking-tight text-text-primary">
              Delete task?
            </DialogTitle>
            <DialogDescription className="text-[13px] text-text-secondary">
              <strong className="font-semibold text-text-primary">{task?.title}</strong> and all
              its subtasks, study sessions, and pomodoro sessions will be removed.
            </DialogDescription>
            <div className="rounded-md border border-danger-border bg-danger-bg px-3 py-2 text-[12px] text-danger-text">
              This action cannot be undone.
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setConfirmDelete(false)} disabled={deleteTask.isPending}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={() => void handleDelete()}
                disabled={deleteTask.isPending}
              >
                {deleteTask.isPending ? 'Deleting…' : 'Delete task'}
              </Button>
            </div>
          </DialogContent>
        </Dialog> : null}
      </DialogContent>
    </Dialog>
  )
}
