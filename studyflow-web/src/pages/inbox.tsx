import { useState, type FormEvent } from 'react'
import { Inbox as InboxIcon, Loader2, Plus } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { TaskRow } from '@/components/tasks/task-row'
import { TaskDetailModal } from '@/components/tasks/task-detail-modal'
import { useCreateTask, useTasks } from '@/hooks/use-tasks'
import type { Task } from '@/types'

export default function InboxPage() {
  const { data: tasks, isLoading } = useTasks({ list: 'inbox', completed: false })
  const createTask = useCreateTask()
  const [title, setTitle] = useState('')
  const [activeId, setActiveId] = useState<number | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    try {
      await createTask.mutateAsync({ title: title.trim(), subject_id: null })
      setTitle('')
    } catch {
    }
  }

  function openTask(task: Task) {
    setActiveId(task.id)
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <h2 className="text-[22px] font-extrabold tracking-tight text-text-primary">Inbox</h2>
        <span className="rounded-full bg-bg-subtle px-2 py-0.5 text-[11px] font-semibold text-text-secondary">
          {tasks?.length ?? 0}
        </span>
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 rounded-xl border-2 border-border-default bg-bg-surface p-[10px_14px] focus-within:border-primary-600"
      >
        <Plus className="h-4 w-4 text-text-tertiary" />
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Capture a task and press Enter"
          maxLength={255}
          className="flex-1 bg-transparent text-[13px] outline-none"
        />
        {title.trim() ? (
          <Button
            type="submit"
            size="sm"
            disabled={createTask.isPending}
            className="h-7 bg-primary-600 hover:bg-primary-700"
          >
            {createTask.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Add'}
          </Button>
        ) : (
          <span className="text-[11px] uppercase tracking-wide text-text-tertiary">Press Enter</span>
        )}
      </form>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-12 rounded-lg" />
          ))}
        </div>
      ) : (tasks?.length ?? 0) === 0 ? (
        <div className="rounded-xl border border-dashed border-border-strong p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-bg-subtle text-text-tertiary">
            <InboxIcon className="h-6 w-6" />
          </div>
          <p className="mt-3 text-[14px] font-semibold text-text-primary">Your inbox is empty</p>
          <p className="mt-1 text-[12px] text-text-secondary">
            Quickly capture a task above and assign it a subject later.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {tasks!.map((task) => (
            <TaskRow key={task.id} task={task} onClick={openTask} />
          ))}
        </div>
      )}

      <TaskDetailModal
        taskId={activeId}
        open={activeId !== null}
        onOpenChange={(o) => !o && setActiveId(null)}
      />
    </div>
  )
}
