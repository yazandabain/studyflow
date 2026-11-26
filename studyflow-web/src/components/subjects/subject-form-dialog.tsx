import { useEffect, useState } from 'react'
import axios from 'axios'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { SUBJECT_COLORS, type Subject } from '@/types'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  subject?: Subject
  onSubmit: (input: { name: string; color: string }) => Promise<unknown>
  title?: string
}

export function SubjectFormDialog({ open, onOpenChange, subject, onSubmit, title }: Props) {
  const [name, setName] = useState(subject?.name ?? '')
  const [color, setColor] = useState(subject?.color ?? SUBJECT_COLORS[0])
  const [errors, setErrors] = useState<{ name?: string; color?: string; form?: string }>({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (open) {
      setName(subject?.name ?? '')
      setColor(subject?.color ?? SUBJECT_COLORS[0])
      setErrors({})
    }
  }, [open, subject])

  async function handleSubmit() {
    setErrors({})
    if (!name.trim()) {
      setErrors({ name: 'Name is required' })
      return
    }
    setSubmitting(true)
    try {
      await onSubmit({ name: name.trim(), color })
      onOpenChange(false)
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 422) {
        const data = err.response.data as { errors?: Record<string, string[]> }
        setErrors({
          name: data.errors?.name?.[0],
          color: data.errors?.color?.[0],
          form: !data.errors?.name && !data.errors?.color ? 'Failed to save subject.' : undefined,
        })
      } else {
        setErrors({ form: 'Failed to save subject.' })
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[420px]">
        <DialogHeader>
          <DialogTitle>{title ?? (subject ? 'Edit subject' : 'New subject')}</DialogTitle>
        </DialogHeader>

        {errors.form ? (
          <div className="rounded-md border border-danger-border bg-danger-bg px-3 py-2 text-[12px] text-danger-text">
            {errors.form}
          </div>
        ) : null}

        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-[12px] font-semibold text-text-secondary">
              Name
            </label>
            <Input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  void handleSubmit()
                }
              }}
              maxLength={100}
              className={cn('h-10', errors.name && 'border-danger-text ring-2 ring-danger-text/20')}
            />
            {errors.name ? (
              <p className="mt-1 text-[11px] text-danger-text">{errors.name}</p>
            ) : null}
          </div>

          <div>
            <label className="mb-2 block text-[12px] font-semibold text-text-secondary">
              Colour
            </label>
            <div className="flex flex-wrap gap-2">
              {SUBJECT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Pick colour ${c}`}
                  onClick={() => setColor(c)}
                  className={cn(
                    'h-7 w-7 rounded-full transition',
                    color !== c && 'hover:scale-110',
                  )}
                  style={{
                    background: c,
                    outline: color === c ? `2px solid ${c}` : 'none',
                    outlineOffset: '2px',
                  }}
                />
              ))}
            </div>
            {errors.color ? (
              <p className="mt-1 text-[11px] text-danger-text">{errors.color}</p>
            ) : null}
          </div>

          <div
            className="rounded-xl border-l-4 bg-bg-surface p-4"
            style={{ borderLeftColor: color }}
          >
            <div className="flex items-center gap-3">
              <div
                className="flex h-9 w-9 items-center justify-center rounded-[9px]"
                style={{ background: `${color}1A`, color }}
              >
                <div className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />
              </div>
              <div>
                <div className="text-[14px] font-bold text-text-primary">
                  {name.trim() || 'Subject name'}
                </div>
                <div className="text-[11px] text-text-tertiary">Live preview</div>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={submitting}>
            Cancel
          </Button>
          <Button
            onClick={() => void handleSubmit()}
            disabled={submitting}
            className="bg-primary-600 hover:bg-primary-700"
          >
            {submitting ? 'Saving…' : subject ? 'Save changes' : 'Create subject'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
