import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { api } from '@/lib/api'
import { toast } from '@/components/ui/toaster'
import type { PomodoroSession, StreakSummary } from '@/types'

function errorMessage(err: unknown): string | undefined {
  if (typeof err === 'object' && err && 'response' in err) {
    const r = (err as { response?: { data?: { message?: string } } }).response
    return r?.data?.message
  }
  return undefined
}

export interface PomodoroFilters {
  task_id?: number
  from?: string
  to?: string
}

function normalize(filters?: PomodoroFilters): PomodoroFilters {
  if (!filters) return {}
  const next: PomodoroFilters = {}
  if (filters.task_id) next.task_id = filters.task_id
  if (filters.from) next.from = filters.from
  if (filters.to) next.to = filters.to
  return next
}

export const pomodorosKey = (filters?: PomodoroFilters) =>
  ['pomodoros', normalize(filters)] as const

export function usePomodoros(filters?: PomodoroFilters) {
  return useQuery({
    queryKey: pomodorosKey(filters),
    queryFn: async () => {
      const norm = normalize(filters)
      const params = new URLSearchParams()
      if (norm.task_id) params.set('task_id', String(norm.task_id))
      if (norm.from) params.set('from', norm.from)
      if (norm.to) params.set('to', norm.to)
      const qs = params.toString()
      return (await api.get<PomodoroSession[]>(`/pomodoros${qs ? `?${qs}` : ''}`)).data
    },
  })
}

export interface PomodoroInput {
  task_id: number
  duration_minutes: number
  started_at: string
  ended_at: string
}

export function useCreatePomodoro() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: PomodoroInput) =>
      (await api.post<PomodoroSession>('/pomodoros', input)).data,
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: ['pomodoros'] })
      qc.invalidateQueries({ queryKey: ['streak'] })
      toast.success(`Logged ${created.duration_minutes} min`, {
        description: created.task?.title,
      })
    },
    onError: (err) => {
      toast.error('Could not log Pomodoro', { description: errorMessage(err) })
    },
  })
}

export function useDeletePomodoro() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/pomodoros/${id}`)
      return id
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['pomodoros'] })
      qc.invalidateQueries({ queryKey: ['streak'] })
      toast.success('Session removed')
    },
    onError: (err) => {
      toast.error('Could not delete session', { description: errorMessage(err) })
    },
  })
}

export function useStreak() {
  return useQuery({
    queryKey: ['streak'] as const,
    queryFn: async () => (await api.get<StreakSummary>('/streak')).data,
  })
}
