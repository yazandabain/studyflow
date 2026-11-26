import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

import { api, TOKEN_STORAGE_KEY } from '@/lib/api'
import { queryClient } from '@/lib/query-client'
import type { User } from '@/types'

interface LoginPayload {
  email: string
  password: string
}

interface RegisterPayload {
  name: string
  email: string
  password: string
  password_confirmation: string
}

interface AuthContextValue {
  user: User | null
  token: string | null
  isLoading: boolean
  login: (payload: LoginPayload) => Promise<void>
  register: (payload: RegisterPayload) => Promise<void>
  logout: () => Promise<void>
  setUser: (user: User) => void
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_STORAGE_KEY))
  const [isLoading, setIsLoading] = useState<boolean>(Boolean(token))

  const persistToken = useCallback((next: string | null) => {
    setToken(next)
    if (next) {
      localStorage.setItem(TOKEN_STORAGE_KEY, next)
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY)
      queryClient.clear()
    }
  }, [])

  const fetchCurrentUser = useCallback(async () => {
    try {
      const { data } = await api.get<User>('/user')
      setUser(data)
    } catch {
      persistToken(null)
      setUser(null)
    } finally {
      setIsLoading(false)
    }
  }, [persistToken])

  useEffect(() => {
    if (!token) {
      setIsLoading(false)
      return
    }
    void fetchCurrentUser()
  }, [token, fetchCurrentUser])

  const login = useCallback<AuthContextValue['login']>(
    async (payload) => {
      const { data } = await api.post<{ token: string; user: User }>('/login', payload)
      persistToken(data.token)
      setUser(data.user)
    },
    [persistToken],
  )

  const register = useCallback<AuthContextValue['register']>(
    async (payload) => {
      const { data } = await api.post<{ token: string; user: User }>('/register', payload)
      persistToken(data.token)
      setUser(data.user)
    },
    [persistToken],
  )

  const logout = useCallback<AuthContextValue['logout']>(async () => {
    try {
      if (token) await api.post('/logout')
    } catch {
      // Clear the local session even if the API cannot be reached.
    }
    persistToken(null)
    setUser(null)
  }, [persistToken, token])

  const value = useMemo<AuthContextValue>(
    () => ({ user, token, isLoading, login, register, logout, setUser }),
    [user, token, isLoading, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider')
  return ctx
}
