import { Check } from 'lucide-react'

import { Checkbox } from '@/components/ui/checkbox'
import { SubjectBadge } from '@/components/subjects/subject-badge'
import { useToggleTaskCompleted } from '@/hooks/use-tasks'
import { cn } from '@/lib/utils'
import { PRIORITY_COLORS, PRIORITY_LABELS, type Task } from '@/types'

interface Props {
  task: Task
  onClick: (task: Task) => void
}

function formatDue(due: string | null) {
  if (!due) return null
  const d = new Date(due)
  if (Number.isNaN(d.getTime())) return null
  const now = new Date()
  const isToday =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  const isOverdue = d.getTime() < now.setHours(0, 0, 0, 0)
  return {
    label: isToday
      ? 'Today'
      : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    overdue: isOverdue && !isToday,
  }
}

export function TaskRow({ task, onClick }: Props) {
  const toggle = useToggleTaskCompleted()
  const due = formatDue(task.due_date)

  function handleToggle(value: boolean | 'indeterminate') {
    toggle.mutate({ id: task.id, completed: value === true })
  }

  return (
    <div className="flex w-full items-center gap-3 rounded-lg border border-border-default bg-bg-surface pl-[14px] transition-colors hover:border-border-strong hover:shadow-sm">
      <Checkbox
        checked={task.completed}
        onCheckedChange={handleToggle}
        aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
      />
      <button
        type="button"
        onClick={() => onClick(task)}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-r-lg py-[10px] pr-[14px] text-left"
      >
        {task.priority ? (
          <span
            className="h-2 w-2 shrink-0 rounded-full"
            style={{ background: PRIORITY_COLORS[task.priority] }}
            aria-label={`${PRIORITY_LABELS[task.priority]} priority`}
          />
        ) : null}
        <span
          className={cn(
            'flex-1 truncate text-[13px] font-medium',
            task.completed ? 'text-text-tertiary line-through' : 'text-text-primary',
          )}
        >
          {task.title}
        </span>
        {task.subject ? <SubjectBadge subject={task.subject} /> : null}
        {task.tags && task.tags.length > 0
          ? task.tags.slice(0, 2).map((tag) => (
              <span
                key={tag.id}
                className="inline-flex items-center rounded-full border border-border-default bg-bg-subtle px-2 py-0.5 text-[11px] font-medium text-text-secondary"
              >
                {tag.name}
              </span>
            ))
          : null}
        {due ? (
          <span
            className={cn(
              'whitespace-nowrap text-[11px]',
              due.overdue ? 'text-danger-text font-semibold' : 'text-text-tertiary',
            )}
          >
            {due.label}
          </span>
        ) : null}
        {task.completed ? <Check className="h-3.5 w-3.5 text-success-text" /> : null}
      </button>
    </div>
  )
}
