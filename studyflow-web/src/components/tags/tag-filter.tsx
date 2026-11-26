import { useTags } from '@/hooks/use-tags'
import { cn } from '@/lib/utils'

interface Props {
  selectedIds: number[]
  onChange: (ids: number[]) => void
  className?: string
}

export function TagFilter({ selectedIds, onChange, className }: Props) {
  const { data: tags = [] } = useTags()

  if (tags.length === 0) return null

  function toggle(id: number) {
    onChange(selectedIds.includes(id) ? selectedIds.filter((x) => x !== id) : [...selectedIds, id])
  }

  return (
    <div className={cn('flex flex-wrap items-center gap-1.5', className)}>
      <span className="mr-1 text-[11px] font-semibold uppercase tracking-wide text-text-tertiary">
        Tags
      </span>
      {tags.map((tag) => {
        const active = selectedIds.includes(tag.id)
        return (
          <button
            key={tag.id}
            type="button"
            onClick={() => toggle(tag.id)}
            className={cn(
              'rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors',
              active
                ? 'border-primary-600 bg-primary-50 text-primary-600'
                : 'border-border-default bg-bg-subtle text-text-secondary hover:border-border-strong',
            )}
          >
            {tag.name}
          </button>
        )
      })}
      {selectedIds.length > 0 ? (
        <button
          type="button"
          onClick={() => onChange([])}
          className="ml-1 text-[11px] font-medium text-text-tertiary hover:text-danger-text"
        >
          Clear
        </button>
      ) : null}
    </div>
  )
}
