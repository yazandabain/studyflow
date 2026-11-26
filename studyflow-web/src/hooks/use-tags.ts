import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { api } from '@/lib/api'
import { toast } from '@/components/ui/toaster'
import type { Tag } from '@/types'

function errorMessage(err: unknown): string | undefined {
  if (typeof err === 'object' && err && 'response' in err) {
    const r = (err as { response?: { data?: { message?: string } } }).response
    return r?.data?.message
  }
  return undefined
}

function isValidationError(err: unknown): boolean {
  return (err as { response?: { status?: number } })?.response?.status === 422
}

export const tagsKey = ['tags'] as const

export function useTags() {
  return useQuery({
    queryKey: tagsKey,
    queryFn: async () => (await api.get<Tag[]>('/tags')).data,
  })
}

function sortTags(list: Tag[]): Tag[] {
  return [...list].sort((a, b) => a.name.localeCompare(b.name))
}

export function useCreateTag() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (name: string) => (await api.post<Tag>('/tags', { name })).data,
    onSuccess: (created) => {
      qc.setQueryData<Tag[]>(tagsKey, (old = []) => sortTags([...old, created]))
      toast.success(`Tag "${created.name}" created`)
    },
    onError: (err) => {
      if (!isValidationError(err)) {
        toast.error('Could not create tag', { description: errorMessage(err) })
      }
    },
  })
}

export function useRenameTag() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, name }: { id: number; name: string }) =>
      (await api.patch<Tag>(`/tags/${id}`, { name })).data,
    onSuccess: (updated) => {
      qc.setQueryData<Tag[]>(tagsKey, (old = []) =>
        sortTags(old.map((t) => (t.id === updated.id ? updated : t))),
      )
      toast.success('Tag renamed')
    },
    onError: (err) => {
      if (!isValidationError(err)) {
        toast.error('Could not rename tag', { description: errorMessage(err) })
      }
    },
  })
}

export function useDeleteTag() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/tags/${id}`)
      return id
    },
    onSuccess: (id) => {
      qc.setQueryData<Tag[]>(tagsKey, (old = []) => old.filter((t) => t.id !== id))
      qc.invalidateQueries({ queryKey: ['tasks'] })
      toast.success('Tag deleted')
    },
    onError: (err) => {
      toast.error('Could not delete tag', { description: errorMessage(err) })
    },
  })
}

export function useAssignTaskTags() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ taskId, tagIds }: { taskId: number; tagIds: number[] }) =>
      (await api.post<Tag[]>(`/tasks/${taskId}/tags`, { tag_ids: tagIds })).data,
    onSuccess: (_data, { taskId }) => {
      qc.invalidateQueries({ queryKey: ['tasks', taskId] })
    },
  })
}

export function useRemoveTaskTag() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ taskId, tagId }: { taskId: number; tagId: number }) => {
      await api.delete(`/tasks/${taskId}/tags/${tagId}`)
      return { taskId, tagId }
    },
    onSuccess: ({ taskId }) => {
      qc.invalidateQueries({ queryKey: ['tasks', taskId] })
    },
  })
}
