import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { api } from '@/lib/api'
import { toast } from '@/components/ui/toaster'
import type { Priority, SmartList, Subtask, Task } from '@/types'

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

export interface TaskFilters {
  list?: SmartList
  subject_id?: number | null
  priority?: Priority
  completed?: boolean
  tag_ids?: number[]
  search?: string
}

function normalizeFilters(filters: TaskFilters | undefined): TaskFilters {
  if (!filters) return {}
  const next: TaskFilters = {}
  if (filters.list) next.list = filters.list
  if (filters.subject_id !== undefined && filters.subject_id !== null) next.subject_id = filters.subject_id
  if (filters.priority) next.priority = filters.priority
  if (filters.completed !== undefined) next.completed = filters.completed
  if (filters.tag_ids && filters.tag_ids.length > 0) next.tag_ids = [...filters.tag_ids].sort()
  if (filters.search && filters.search.trim()) next.search = filters.search.trim()
  return next
}

export const tasksKey = (filters?: TaskFilters) =>
  ['tasks', normalizeFilters(filters)] as const

export const taskKey = (id: number | string) => ['tasks', Number(id)] as const

export function useTasks(filters?: TaskFilters) {
  return useQuery({
    queryKey: tasksKey(filters),
    queryFn: async () => {
      const norm = normalizeFilters(filters)
      const params = new URLSearchParams()
      if (norm.list) params.set('list', norm.list)
      if (norm.subject_id !== undefined && norm.subject_id !== null)
        params.set('subject_id', String(norm.subject_id))
      if (norm.priority) params.set('priority', String(norm.priority))
      if (norm.completed !== undefined) params.set('completed', norm.completed ? '1' : '0')
      if (norm.search) params.set('search', norm.search)
      if (norm.tag_ids) for (const id of norm.tag_ids) params.append('tag_ids[]', String(id))
      const qs = params.toString()
      return (await api.get<Task[]>(`/tasks${qs ? `?${qs}` : ''}`)).data
    },
  })
}

export function useTask(id: number | string | undefined) {
  return useQuery({
    queryKey: id !== undefined ? taskKey(id) : ['tasks', 'none'],
    enabled: id !== undefined,
    queryFn: async () => (await api.get<Task>(`/tasks/${id}`)).data,
  })
}

export interface TaskInput {
  title: string
  description?: string | null
  subject_id?: number | null
  priority?: Priority | null
  due_date?: string | null
  completed?: boolean
}

export function useCreateTask() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: TaskInput) => (await api.post<Task>('/tasks', input)).data,
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: ['tasks'] })
      qc.invalidateQueries({ queryKey: ['subjects'] })
      toast.success(`Task "${created.title}" added`)
    },
    onError: (err) => {
      if (!isValidationError(err)) {
        toast.error('Could not create task', { description: errorMessage(err) })
      }
    },
  })
}

export function useUpdateTask() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, input }: { id: number; input: Partial<TaskInput> }) =>
      (await api.patch<Task>(`/tasks/${id}`, input)).data,
    onMutate: async ({ id, input }) => {
      await qc.cancelQueries({ queryKey: taskKey(id) })
      const previous = qc.getQueryData<Task>(taskKey(id))
      if (previous) {
        qc.setQueryData<Task>(taskKey(id), { ...previous, ...input } as Task)
      }
      return { previous }
    },
    onError: (err, { id }, ctx) => {
      if (ctx?.previous) qc.setQueryData(taskKey(id), ctx.previous)
      if (!isValidationError(err)) {
        toast.error('Could not save task', { description: errorMessage(err) })
      }
    },
    onSuccess: (updated) => {
      qc.setQueryData(taskKey(updated.id), updated)
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['tasks'] })
      qc.invalidateQueries({ queryKey: ['subjects'] })
    },
  })
}

export function useToggleTaskCompleted() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, completed }: { id: number; completed: boolean }) =>
      (await api.patch<Task>(`/tasks/${id}`, { completed })).data,
    onMutate: async ({ id, completed }) => {
      await qc.cancelQueries({ queryKey: ['tasks'] })
      const matches = qc
        .getQueryCache()
        .findAll({ queryKey: ['tasks'] })
        .map((q) => ({ key: q.queryKey, value: q.state.data as unknown }))
      for (const { key, value } of matches) {
        if (Array.isArray(value)) {
          qc.setQueryData<Task[]>(
            key as readonly unknown[] as never,
            (value as Task[]).map((t) => (t.id === id ? { ...t, completed } : t)),
          )
        }
      }
      const single = qc.getQueryData<Task>(taskKey(id))
      if (single) qc.setQueryData(taskKey(id), { ...single, completed })
      return { matches }
    },
    onError: (err) => {
      qc.invalidateQueries({ queryKey: ['tasks'] })
      toast.error('Could not toggle task', { description: errorMessage(err) })
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['tasks'] })
    },
  })
}

export function useDeleteTask() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/tasks/${id}`)
      return id
    },
    onSuccess: (id) => {
      qc.removeQueries({ queryKey: taskKey(id) })
      qc.invalidateQueries({ queryKey: ['tasks'] })
      qc.invalidateQueries({ queryKey: ['subjects'] })
      qc.invalidateQueries({ queryKey: ['study-sessions'] })
      qc.invalidateQueries({ queryKey: ['pomodoros'] })
      toast.success('Task deleted')
    },
    onError: (err) => {
      toast.error('Could not delete task', { description: errorMessage(err) })
    },
  })
}

// ----- Subtasks -----

export function useCreateSubtask(taskId: number) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (title: string) =>
      (await api.post<Subtask>(`/tasks/${taskId}/subtasks`, { title })).data,
    onSuccess: (created) => {
      qc.setQueryData<Task | undefined>(taskKey(taskId), (old) => {
        if (!old) return old
        return { ...old, subtasks: [...(old.subtasks ?? []), created] }
      })
    },
  })
}

export function useUpdateSubtask(taskId: number) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, input }: { id: number; input: Partial<Pick<Subtask, 'title' | 'completed'>> }) =>
      (await api.patch<Subtask>(`/subtasks/${id}`, input)).data,
    onMutate: async ({ id, input }) => {
      await qc.cancelQueries({ queryKey: taskKey(taskId) })
      const previous = qc.getQueryData<Task>(taskKey(taskId))
      if (previous?.subtasks) {
        qc.setQueryData<Task>(taskKey(taskId), {
          ...previous,
          subtasks: previous.subtasks.map((s) => (s.id === id ? { ...s, ...input } : s)),
        })
      }
      return { previous }
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) qc.setQueryData(taskKey(taskId), ctx.previous)
    },
    onSuccess: (updated) => {
      qc.setQueryData<Task | undefined>(taskKey(taskId), (old) => {
        if (!old?.subtasks) return old
        return { ...old, subtasks: old.subtasks.map((s) => (s.id === updated.id ? updated : s)) }
      })
    },
  })
}

export function useDeleteSubtask(taskId: number) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/subtasks/${id}`)
      return id
    },
    onSuccess: (id) => {
      qc.setQueryData<Task | undefined>(taskKey(taskId), (old) => {
        if (!old?.subtasks) return old
        return { ...old, subtasks: old.subtasks.filter((s) => s.id !== id) }
      })
    },
  })
}
