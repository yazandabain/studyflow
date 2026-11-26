import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { api } from '@/lib/api'
import type { AdminStats, AdminUserDetail, AdminUserRow, AdminUserSort } from '@/types'

export function useAdminStats() {
  return useQuery({
    queryKey: ['admin', 'stats'] as const,
    queryFn: async () => (await api.get<AdminStats>('/admin/stats')).data,
  })
}

export function useAdminUsers(sort: AdminUserSort = 'name') {
  return useQuery({
    queryKey: ['admin', 'users', sort] as const,
    queryFn: async () =>
      (await api.get<AdminUserRow[]>(`/admin/users?sort=${sort}`)).data,
  })
}

export function useAdminUser(id: number | null) {
  return useQuery({
    queryKey: ['admin', 'users', 'detail', id] as const,
    enabled: id !== null,
    queryFn: async () => (await api.get<AdminUserDetail>(`/admin/users/${id}`)).data,
  })
}

export function useDeleteAdminUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/admin/users/${id}`)
      return id
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin'] })
    },
  })
}
