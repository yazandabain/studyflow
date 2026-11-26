import { useState, type FormEvent } from 'react'
import axios from 'axios'
import { Loader2, Pencil, Plus, Tag as TagIcon, Trash2, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import {
  useCreateTag,
  useDeleteTag,
  useRenameTag,
  useTags,
} from '@/hooks/use-tags'
import type { Tag } from '@/types'

function fieldError(err: unknown, field: string): string | undefined {
  if (axios.isAxiosError(err) && err.response?.status === 422) {
    const data = err.response.data as { errors?: Record<string, string[]> }
    return data.errors?.[field]?.[0]
  }
  return undefined
}

export default function TagsPage() {
  const { data: tags, isLoading, isError } = useTags()
  const createTag = useCreateTag()
  const renameTag = useRenameTag()
  const deleteTag = useDeleteTag()

  const [newName, setNewName] = useState('')
  const [createError, setCreateError] = useState<string | undefined>(undefined)

  const [editing, setEditing] = useState<Tag | null>(null)
  const [editName, setEditName] = useState('')
  const [editError, setEditError] = useState<string | undefined>(undefined)

  const [deleteTarget, setDeleteTarget] = useState<Tag | null>(null)

  async function handleCreate(e: FormEvent) {
    e.preventDefault()
    setCreateError(undefined)
    if (!newName.trim()) return
    try {
      await createTag.mutateAsync(newName.trim())
      setNewName('')
    } catch (err) {
      setCreateError(fieldError(err, 'name') ?? 'Failed to create tag.')
    }
  }

  async function handleRename() {
    if (!editing) return
    setEditError(undefined)
    if (!editName.trim()) {
      setEditError('Name is required')
      return
    }
    try {
      await renameTag.mutateAsync({ id: editing.id, name: editName.trim() })
      setEditing(null)
    } catch (err) {
      setEditError(fieldError(err, 'name') ?? 'Failed to rename tag.')
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return
    try {
      await deleteTag.mutateAsync(deleteTarget.id)
      setDeleteTarget(null)
    } catch {
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[22px] font-extrabold tracking-tight text-text-primary">Tags</h2>
        <p className="mt-1 text-[13px] text-text-secondary">
          Tags are private to your account and can be applied to any task.
        </p>
      </div>

      <form onSubmit={handleCreate} className="flex max-w-md gap-2">
        <Input
          value={newName}
          onChange={(e) => { setNewName(e.target.value); setCreateError(undefined) }}
          placeholder="New tag name"
          maxLength={50}
          className="h-10"
        />
        <Button
          type="submit"
          disabled={createTag.isPending || !newName.trim()}
          className="h-10 bg-primary-600 hover:bg-primary-700"
        >
          {createTag.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          Add
        </Button>
      </form>
      {createError ? <p className="-mt-2 text-[11px] text-danger-text">{createError}</p> : null}

      {isError ? (
        <div className="rounded-md border border-danger-border bg-danger-bg px-3 py-2 text-[12px] text-danger-text">
          Failed to load tags.
        </div>
      ) : null}

      <div className="rounded-xl border border-border-default bg-bg-surface">
        {isLoading ? (
          <div className="space-y-2 p-4">
            <Skeleton className="h-8 w-1/2" />
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-8 w-1/3" />
          </div>
        ) : (tags?.length ?? 0) === 0 ? (
          <div className="flex flex-col items-center gap-2 p-10 text-center text-text-secondary">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-bg-subtle text-text-tertiary">
              <TagIcon className="h-5 w-5" />
            </div>
            <p className="text-[13px] font-semibold text-text-primary">No tags yet</p>
            <p className="text-[12px]">Create your first tag using the form above.</p>
          </div>
        ) : (
          <ul className="divide-y divide-border-default">
            {tags!.map((tag) => (
              <li key={tag.id} className="flex items-center justify-between px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full border border-border-default bg-bg-subtle px-2.5 py-0.5 text-[11px] font-medium text-text-secondary">
                    {tag.name}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 px-2 text-text-secondary"
                    onClick={() => { setEditing(tag); setEditName(tag.name); setEditError(undefined) }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Rename
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 px-2 text-text-secondary hover:text-danger-text"
                    onClick={() => setDeleteTarget(tag)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Dialog open={editing !== null} onOpenChange={(v) => !v && setEditing(null)}>
        <DialogContent className="max-w-[420px]">
          <DialogHeader>
            <DialogTitle>Rename tag</DialogTitle>
          </DialogHeader>
          <Input
            autoFocus
            value={editName}
            onChange={(e) => { setEditName(e.target.value); setEditError(undefined) }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                void handleRename()
              }
            }}
            maxLength={50}
            className="h-10"
          />
          {editError ? <p className="text-[11px] text-danger-text">{editError}</p> : null}
          <DialogFooter>
            <Button variant="ghost" onClick={() => setEditing(null)}>
              <X className="h-4 w-4" />
              Cancel
            </Button>
            <Button
              onClick={() => void handleRename()}
              disabled={renameTag.isPending}
              className="bg-primary-600 hover:bg-primary-700"
            >
              {renameTag.isPending ? 'Saving…' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteTarget !== null} onOpenChange={(v) => !v && setDeleteTarget(null)}>
        <DialogContent className="max-w-[440px]">
          <DialogHeader>
            <DialogTitle>Delete tag?</DialogTitle>
          </DialogHeader>
          <p className="text-[13px] text-text-secondary">
            <strong className="font-semibold text-text-primary">{deleteTarget?.name}</strong> will be
            removed and unassigned from any tasks it was applied to. The tasks themselves are not
            affected.
          </p>
          <div className="rounded-md border border-danger-border bg-danger-bg px-3 py-2 text-[12px] text-danger-text">
            This action cannot be undone.
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDeleteTarget(null)} disabled={deleteTag.isPending}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => void handleDelete()}
              disabled={deleteTag.isPending}
            >
              {deleteTag.isPending ? (
                <><Loader2 className="h-4 w-4 animate-spin" /> Deleting…</>
              ) : (
                'Delete tag'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
