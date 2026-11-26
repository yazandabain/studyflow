import { useMemo, useState } from 'react'
import axios from 'axios'
import { Check, Plus, X } from 'lucide-react'

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Input } from '@/components/ui/input'
import { useCreateTag, useTags } from '@/hooks/use-tags'
import { cn } from '@/lib/utils'
import type { Tag } from '@/types'

interface Props {
  selectedIds: number[]
  onChange: (ids: number[]) => void
  emptyHint?: string
  disabled?: boolean
}

export function TagSelector({ selectedIds, onChange, emptyHint, disabled }: Props) {
  const { data: tags = [] } = useTags()
  const createTag = useCreateTag()

  const [open, setOpen] = useState(false)
  const [filter, setFilter] = useState('')
  const [error, setError] = useState<string | null>(null)

  const selected = useMemo(
    () => tags.filter((t) => selectedIds.includes(t.id)),
    [tags, selectedIds],
  )

  const matches = useMemo(() => {
    const q = filter.trim().toLowerCase()
    return q ? tags.filter((t) => t.name.toLowerCase().includes(q)) : tags
  }, [tags, filter])

  const exactMatch = tags.find((t) => t.name.toLowerCase() === filter.trim().toLowerCase())
  const canCreate = filter.trim().length > 0 && !exactMatch

  function toggle(tag: Tag) {
    if (selectedIds.includes(tag.id)) {
      onChange(selectedIds.filter((id) => id !== tag.id))
    } else {
      onChange([...selectedIds, tag.id])
    }
  }

  function remove(tag: Tag) {
    onChange(selectedIds.filter((id) => id !== tag.id))
  }

  async function createAndSelect() {
    setError(null)
    try {
      const tag = await createTag.mutateAsync(filter.trim())
      onChange([...selectedIds, tag.id])
      setFilter('')
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 422) {
        const data = err.response.data as { errors?: { name?: string[] } }
        setError(data.errors?.name?.[0] ?? 'Failed to create tag.')
      } else {
        setError('Failed to create tag.')
      }
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {selected.map((tag) => (
          <span
            key={tag.id}
            className="inline-flex items-center gap-1 rounded-full border border-border-default bg-bg-subtle px-2 py-0.5 text-[11px] font-medium text-text-secondary"
          >
            {tag.name}
            {!disabled ? (
              <button
                type="button"
                aria-label={`Remove ${tag.name}`}
                onClick={() => remove(tag)}
                className="text-text-tertiary hover:text-danger-text"
              >
                <X className="h-3 w-3" />
              </button>
            ) : null}
          </span>
        ))}
        {selected.length === 0 && emptyHint ? (
          <span className="text-[11px] text-text-tertiary">{emptyHint}</span>
        ) : null}

        <Popover open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setFilter(''); setError(null) } }}>
          <PopoverTrigger asChild>
            <button
              type="button"
              disabled={disabled}
              className="inline-flex items-center gap-1 rounded-full border border-dashed border-border-strong px-2 py-0.5 text-[11px] font-medium text-text-secondary hover:border-primary-600 hover:text-primary-600 disabled:opacity-50"
            >
              <Plus className="h-3 w-3" /> Add tag
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-64 p-2">
            <Input
              autoFocus
              placeholder="Search or create tag…"
              value={filter}
              onChange={(e) => { setFilter(e.target.value); setError(null) }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && canCreate) {
                  e.preventDefault()
                  void createAndSelect()
                }
              }}
              maxLength={50}
              className="h-9 text-[13px]"
            />
            {error ? (
              <p className="mt-1 text-[11px] text-danger-text">{error}</p>
            ) : null}
            <div className="mt-2 max-h-56 overflow-y-auto">
              {matches.length === 0 && !canCreate ? (
                <p className="px-2 py-3 text-center text-[12px] text-text-tertiary">
                  No tags yet. Type to create one.
                </p>
              ) : null}
              {matches.map((tag) => {
                const isSelected = selectedIds.includes(tag.id)
                return (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => toggle(tag)}
                    className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-[12px] hover:bg-bg-hover"
                  >
                    <span>{tag.name}</span>
                    {isSelected ? (
                      <Check className="h-3.5 w-3.5 text-primary-600" />
                    ) : null}
                  </button>
                )
              })}
              {canCreate ? (
                <button
                  type="button"
                  onClick={() => void createAndSelect()}
                  disabled={createTag.isPending}
                  className={cn(
                    'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[12px] text-primary-600 hover:bg-primary-50 disabled:opacity-50',
                  )}
                >
                  <Plus className="h-3.5 w-3.5" /> Create "{filter.trim()}"
                </button>
              ) : null}
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  )
}
