import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, Plus } from 'lucide-react'

import { Skeleton } from '@/components/ui/skeleton'
import { SubjectFormDialog } from '@/components/subjects/subject-form-dialog'
import { useCreateSubject, useSubjects } from '@/hooks/use-subjects'
import { useTasks } from '@/hooks/use-tasks'
import type { Subject } from '@/types'

function SubjectCard({ subject }: { subject: Subject }) {
  const taskCount = subject.tasks_count ?? 0
  return (
    <Link
      to={`/subjects/${subject.id}`}
      className="group block rounded-xl border border-l-4 border-border-default bg-bg-surface p-[18px_20px] transition-all hover:shadow-md"
      style={{ borderLeftColor: subject.color }}
    >
      <div className="flex items-start justify-between">
        <div
          className="flex h-9 w-9 items-center justify-center rounded-[9px]"
          style={{ background: `${subject.color}1A`, color: subject.color }}
        >
          <BookOpen className="h-[18px] w-[18px]" />
        </div>
      </div>
      <div className="mt-4">
        <h3 className="text-[15px] font-bold tracking-tight text-text-primary">{subject.name}</h3>
        <div className="mt-1 text-[12px] text-text-secondary">
          {taskCount} {taskCount === 1 ? 'task' : 'tasks'}
        </div>
      </div>
    </Link>
  )
}

function NewSubjectCard({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-[120px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border-strong bg-transparent p-[18px_20px] text-text-secondary transition-colors hover:border-primary-600 hover:bg-primary-50 hover:text-primary-600"
    >
      <Plus className="h-5 w-5" />
      <span className="text-[13px] font-semibold">New subject</span>
    </button>
  )
}

export default function SubjectsPage() {
  const { data: subjects, isLoading, isError } = useSubjects()
  const createSubject = useCreateSubject()
  const [dialogOpen, setDialogOpen] = useState(false)
  const { data: weekTasks } = useTasks({ list: 'this_week' })
  const { data: completedTasks } = useTasks({ completed: true })

  const totalSubjects = subjects?.length ?? 0
  const totalTasks = (subjects ?? []).reduce((acc, s) => acc + (s.tasks_count ?? 0), 0)
  const dueThisWeek = weekTasks?.length ?? 0
  const avgCompletion = totalTasks > 0 ? Math.round(((completedTasks?.length ?? 0) / totalTasks) * 100) : 0

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[22px] font-extrabold tracking-tight text-text-primary">Subjects</h2>
        <p className="mt-1 text-[13px] text-text-secondary">
          Organise your tasks by university course.
        </p>
      </div>

      {isError ? (
        <div className="rounded-md border border-danger-border bg-danger-bg px-3 py-2 text-[12px] text-danger-text">
          Failed to load subjects.
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {isLoading
          ? Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-[120px] rounded-xl" />
            ))
          : (subjects ?? []).map((subject) => (
              <SubjectCard key={subject.id} subject={subject} />
            ))}
        {!isLoading ? <NewSubjectCard onClick={() => setDialogOpen(true)} /> : null}
      </div>

      {!isLoading && subjects ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <SummaryStat label="Total tasks" value={totalTasks} />
          <SummaryStat label="Due this week" value={dueThisWeek} />
          <SummaryStat label="Avg completion" value={avgCompletion} suffix="%" />
          <SummaryStat label="Active subjects" value={totalSubjects} />
        </div>
      ) : null}

      <SubjectFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSubmit={(input) => createSubject.mutateAsync(input)}
      />
    </div>
  )
}

function SummaryStat({ label, value, suffix = '' }: { label: string; value: number; suffix?: string }) {
  return (
    <div className="rounded-xl border border-border-default bg-bg-surface p-[14px_16px]">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-text-tertiary">
        {label}
      </div>
      <div className="mt-1 text-[22px] font-extrabold tracking-tight text-text-primary">
        {value}{suffix}
      </div>
    </div>
  )
}
