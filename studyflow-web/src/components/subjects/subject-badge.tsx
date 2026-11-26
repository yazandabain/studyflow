import { cn } from '@/lib/utils'
import type { Subject } from '@/types'

interface Props {
  subject: Pick<Subject, 'name' | 'color'>
  className?: string
}

export function SubjectBadge({ subject, className }: Props) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold',
        className,
      )}
      style={{
        background: `${subject.color}1A`,
        color: subject.color,
        border: `1px solid ${subject.color}40`,
      }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: subject.color }} />
      {subject.name}
    </span>
  )
}
