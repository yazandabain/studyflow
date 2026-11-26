import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { api } from '@/lib/api'
import { toast } from '@/components/ui/toaster'
import type { Subject } from '@/types'

function errorMessage(err: unknown): string | undefined {
  if (typeof err === 'object' && err && 'response' in err) {
    const r = (err as { response?: { data?: { message?: string } } }).response
    return r?.data?.message
  }
  return undefined
}

export const subjectsKey = ['subjects'] as const
export const subjectKey = (id: number | string) => ['subjects', Number(id)] as const

export function useSubjects() {
  return useQuery({
    queryKey: subjectsKey,
    queryFn: async () => (await api.get<Subject[]>('/subjects')).data,
  })
}

export function useSubject(id: number | string | undefined) {
  return useQuery({
    queryKey: id !== undefined ? subjectKey(id) : ['subjects', 'none'],
    enabled: id !== undefined,
    queryFn: async () => (await api.get<Subject>(`/subjects/${id}`)).data,
  })
}

interface SubjectInput {
  name: string
  color: string
}

export function useCreateSubject() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: SubjectInput) =>
      (await api.post<Subject>('/subjects', input)).data,
    onSuccess: (created) => {
      qc.setQueryData<Subject[]>(subjectsKey, (old = []) =>
        [...old, created].sort((a, b) => a.name.localeCompare(b.name)),
      )
      toast.success(`Subject "${created.name}" created`)
    },
    onError: (err) => {
      if ((err as { response?: { status?: number } })?.response?.status !== 422) {
        toast.error('Could not create subject', { description: errorMessage(err) })
      }
    },
  })
}

export function useUpdateSubject(id: number) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: Partial<SubjectInput>) =>
      (await api.patch<Subject>(`/subjects/${id}`, input)).data,
    onSuccess: (updated) => {
      qc.setQueryData<Subject>(subjectKey(id), updated)
      qc.setQueryData<Subject[]>(subjectsKey, (old = []) =>
        old.map((s) => (s.id === id ? updated : s)).sort((a, b) => a.name.localeCompare(b.name)),
      )
      toast.success('Subject updated')
    },
    onError: (err) => {
      if ((err as { response?: { status?: number } })?.response?.status !== 422) {
        toast.error('Could not update subject', { description: errorMessage(err) })
      }
    },
  })
}

export function useDeleteSubject() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/subjects/${id}`)
      return id
    },
    onSuccess: (id) => {
      qc.setQueryData<Subject[]>(subjectsKey, (old = []) => old.filter((s) => s.id !== id))
      qc.removeQueries({ queryKey: subjectKey(id) })
      qc.invalidateQueries({ queryKey: ['tasks'] })
      toast.success('Subject deleted')
    },
    onError: (err) => {
      toast.error('Could not delete subject', { description: errorMessage(err) })
    },
  })
}
