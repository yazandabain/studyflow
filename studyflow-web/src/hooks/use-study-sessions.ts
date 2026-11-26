import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { api } from '@/lib/api'
import { toast } from '@/components/ui/toaster'
import type { StudySession } from '@/types'

function errorMessage(err: unknown): string | undefined {
  if (typeof err === 'object' && err && 'response' in err) {
    const r = (err as { response?: { data?: { message?: string } } }).response
    return r?.data?.message
  }
  return undefined
}

export interface StudySessionFilters {
  task_id?: number
  from?: string
  to?: string
}

function normalize(filters?: StudySessionFilters): StudySessionFilters {
  if (!filters) return {}
  const next: StudySessionFilters = {}
  if (filters.task_id) next.task_id = filters.task_id
  if (filters.from) next.from = filters.from
  if (filters.to) next.to = filters.to
  return next
}

export const studySessionsKey = (filters?: StudySessionFilters) =>
  ['study-sessions', normalize(filters)] as const

export const studySessionKey = (id: number | string) =>
  ['study-sessions', Number(id)] as const

export function useStudySessions(filters?: StudySessionFilters) {
  return useQuery({
    queryKey: studySessionsKey(filters),
    queryFn: async () => {
      const norm = normalize(filters)
      const params = new URLSearchParams()
      if (norm.task_id) params.set('task_id', String(norm.task_id))
      if (norm.from) params.set('from', norm.from)
      if (norm.to) params.set('to', norm.to)
      const qs = params.toString()
      return (await api.get<StudySession[]>(`/study-sessions${qs ? `?${qs}` : ''}`)).data
    },
  })
}

export interface StudySessionInput {
  task_id: number
  start_time: string
  end_time: string
  completed?: boolean
}

export function useCreateStudySession() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: StudySessionInput) =>
      (await api.post<StudySession>('/study-sessions', input)).data,
    onMutate: async (input) => {
      await qc.cancelQueries({ queryKey: ['study-sessions'] })
      const tempId = -Math.floor(Math.random() * 1_000_000) - 1
      const optimistic: StudySession = {
        id: tempId,
        user_id: 0,
        task_id: input.task_id,
        start_time: input.start_time,
        end_time: input.end_time,
        completed: input.completed ?? false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }
      const matches = qc
        .getQueryCache()
        .findAll({ queryKey: ['study-sessions'] })
        .map((q) => ({ key: q.queryKey, value: q.state.data as unknown }))
      for (const { key, value } of matches) {
        if (Array.isArray(value)) {
          qc.setQueryData<StudySession[]>(
            key as readonly unknown[] as never,
            [...(value as StudySession[]), optimistic],
          )
        }
      }
      return { tempId, matches }
    },
    onError: (_err, _input, ctx) => {
      if (ctx) {
        for (const { key, value } of ctx.matches) {
          if (Array.isArray(value)) {
            qc.setQueryData<StudySession[]>(key as readonly unknown[] as never, value as StudySession[])
          }
        }
      }
    },
    onSuccess: (created, _input, ctx) => {
      if (!ctx) return
      const tempId = ctx.tempId
      const cacheMatches = qc
        .getQueryCache()
        .findAll({ queryKey: ['study-sessions'] })
        .map((q) => ({ key: q.queryKey, value: q.state.data as unknown }))
      for (const { key, value } of cacheMatches) {
        if (Array.isArray(value)) {
          qc.setQueryData<StudySession[]>(
            key as readonly unknown[] as never,
            (value as StudySession[]).map((s) => (s.id === tempId ? created : s)),
          )
        }
      }
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['study-sessions'] })
    },
  })
}

export function useUpdateStudySession() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, input }: { id: number; input: Partial<StudySessionInput> }) =>
      (await api.patch<StudySession>(`/study-sessions/${id}`, input)).data,
    onMutate: async ({ id, input }) => {
      await qc.cancelQueries({ queryKey: ['study-sessions'] })
      const matches = qc
        .getQueryCache()
        .findAll({ queryKey: ['study-sessions'] })
        .map((q) => ({ key: q.queryKey, value: q.state.data as unknown }))
      for (const { key, value } of matches) {
        if (Array.isArray(value)) {
          qc.setQueryData<StudySession[]>(
            key as readonly unknown[] as never,
            (value as StudySession[]).map((s) =>
              s.id === id ? ({ ...s, ...input } as StudySession) : s,
            ),
          )
        }
      }
      return { matches }
    },
    onError: (_err, _vars, ctx) => {
      if (ctx) {
        for (const { key, value } of ctx.matches) {
          if (Array.isArray(value)) {
            qc.setQueryData<StudySession[]>(key as readonly unknown[] as never, value as StudySession[])
          }
        }
      }
    },
    onSuccess: (updated) => {
      qc.setQueryData(studySessionKey(updated.id), updated)
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['study-sessions'] })
    },
  })
}

export function useDeleteStudySession() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/study-sessions/${id}`)
      return id
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['study-sessions'] })
      toast.success('Session deleted')
    },
    onError: (err) => {
      toast.error('Could not delete session', { description: errorMessage(err) })
    },
  })
}
