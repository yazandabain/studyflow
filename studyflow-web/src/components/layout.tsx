import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Calendar,
  ChevronRight,
  Inbox,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Menu,
  Search,
  Settings,
  Timer,
  Users as UsersIcon,
  X,
  Zap,
  BookOpen,
  Shield,
} from 'lucide-react'

import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Input } from '@/components/ui/input'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAuth } from '@/contexts/auth-context'
import { useSubjects } from '@/hooks/use-subjects'
import { cn } from '@/lib/utils'

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/inbox', label: 'Inbox', icon: Inbox },
  { to: '/tasks', label: 'Tasks', icon: ListTodo },
  { to: '/calendar', label: 'Calendar', icon: Calendar },
  { to: '/pomodoro', label: 'Pomodoro', icon: Timer },
  { to: '/settings', label: 'Settings', icon: Settings },
]

const PAGE_TITLES: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/inbox': 'Inbox',
  '/subjects': 'Subjects',
  '/tasks': 'Tasks',
  '/tags': 'Tags',
  '/calendar': 'Calendar',
  '/pomodoro': 'Pomodoro',
  '/settings': 'Settings',
  '/admin': 'Admin Overview',
  '/admin/users': 'User Management',
}


function initials(name?: string | null) {
  if (!name) return 'SF'
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('')
}

interface SidebarProps {
  user: ReturnType<typeof useAuth>['user']
  logout: () => Promise<void>
  onNavigate?: () => void
}

function SidebarBody({ user, logout, onNavigate }: SidebarProps) {
  const { data: subjects = [] } = useSubjects()
  const [subjectsOpen, setSubjectsOpen] = useState(false)

  return (
    <>
      <div className="flex items-center gap-2 px-5 py-4">
        <div className="flex h-7 w-7 items-center justify-center rounded-[7px] bg-primary-600">
          <Zap className="h-4 w-4 text-white" />
        </div>
        <span className="text-[15px] font-extrabold tracking-tight text-text-primary">
          StudyFlow
        </span>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-2 rounded-lg px-3 py-2 text-[13px] font-medium text-text-secondary transition-colors',
                isActive
                  ? 'bg-primary-50 text-primary-600 font-semibold'
                  : 'hover:bg-bg-hover hover:text-text-primary',
              )
            }
          >
            <Icon className="h-4 w-4" />
            {label}
          </NavLink>
        ))}

        <div>
          <button
            type="button"
            onClick={() => setSubjectsOpen((o) => !o)}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[13px] font-medium text-text-secondary transition-colors hover:bg-bg-hover hover:text-text-primary"
          >
            <BookOpen className="h-4 w-4" />
            <span className="flex-1 text-left">Subjects</span>
            <ChevronRight
              className={cn('h-3.5 w-3.5 text-text-tertiary transition-transform', subjectsOpen && 'rotate-90')}
            />
          </button>
          {subjectsOpen ? (
            <div className="ml-3 mt-0.5 space-y-0.5 border-l border-border-default pl-3">
              <NavLink
                to="/subjects"
                end
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2 rounded-md px-2 py-1.5 text-[12px] font-medium transition-colors',
                    isActive
                      ? 'bg-primary-50 text-primary-600 font-semibold'
                      : 'text-text-secondary hover:bg-bg-hover hover:text-text-primary',
                  )
                }
              >
                All subjects
              </NavLink>
              {subjects.map((s) => (
                <NavLink
                  key={s.id}
                  to={`/subjects/${s.id}`}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-2 rounded-md px-2 py-1.5 text-[12px] font-medium transition-colors',
                      isActive
                        ? 'font-semibold'
                        : 'text-text-secondary hover:bg-bg-hover hover:text-text-primary',
                    )
                  }
                  style={({ isActive }) => isActive ? { color: s.color, background: `${s.color}15` } : undefined}
                >
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: s.color }} />
                  <span className="truncate">{s.name}</span>
                </NavLink>
              ))}
            </div>
          ) : null}
        </div>

        {user?.role === 'admin' ? (
          <>
            <div className="my-3 border-t border-border-default" />
            <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-text-tertiary">
              Admin
            </div>
            <NavLink
              to="/admin"
              end
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-2 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors',
                  isActive
                    ? 'bg-admin-bg text-admin-text font-semibold'
                    : 'text-text-secondary hover:bg-bg-hover hover:text-text-primary',
                )
              }
            >
              <Shield className="h-4 w-4" />
              Admin Overview
            </NavLink>
            <NavLink
              to="/admin/users"
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-2 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors',
                  isActive
                    ? 'bg-admin-bg text-admin-text font-semibold'
                    : 'text-text-secondary hover:bg-bg-hover hover:text-text-primary',
                )
              }
            >
              <UsersIcon className="h-4 w-4" />
              User Management
            </NavLink>
          </>
        ) : null}
      </nav>

      <DropdownMenu>
        <DropdownMenuTrigger className="flex items-center gap-2 border-t border-border-default px-4 py-3 text-left hover:bg-bg-hover">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="bg-primary-50 text-[11px] font-semibold text-primary-700">
              {initials(user?.name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-semibold text-text-primary">
              {user?.name ?? 'Loading…'}
            </div>
            <div className="truncate text-[11px] text-text-tertiary">{user?.email}</div>
          </div>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuItem asChild>
            <Link to="/settings" onClick={onNavigate}>
              <Settings className="h-4 w-4" />
              Profile settings
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => void logout()}>
            <LogOut className="h-4 w-4" />
            Log out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  )
}

function HeaderSearch() {
  const navigate = useNavigate()
  const [value, setValue] = useState('')
  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const q = value.trim()
    if (!q) return
    navigate(`/tasks?search=${encodeURIComponent(q)}`)
    setValue('')
  }
  return (
    <form onSubmit={handleSubmit} className="relative hidden sm:block">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-tertiary" />
      <Input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="h-9 w-[180px] pl-9 text-[13px] md:w-[220px]"
        placeholder="Search tasks…"
      />
    </form>
  )
}

export function Layout() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const [drawerOpen, setDrawerOpen] = useState(false)

  useEffect(() => {
    setDrawerOpen(false)
  }, [location.pathname])

  const title =
    PAGE_TITLES[location.pathname] ??
    (location.pathname.startsWith('/subjects/') ? 'Subject' : 'StudyFlow')

  return (
    <div className="flex h-screen bg-bg-page">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-border-default bg-bg-surface md:flex">
        <SidebarBody user={user} logout={logout} />
      </aside>

      {drawerOpen ? (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setDrawerOpen(false)}
            aria-hidden
          />
          <aside className="relative flex h-full w-[260px] flex-col border-r border-border-default bg-bg-surface shadow-xl">
            <button
              type="button"
              aria-label="Close menu"
              onClick={() => setDrawerOpen(false)}
              className="absolute right-2 top-2 rounded-md p-1.5 text-text-tertiary hover:bg-bg-hover"
            >
              <X className="h-4 w-4" />
            </button>
            <SidebarBody user={user} logout={logout} onNavigate={() => setDrawerOpen(false)} />
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between gap-3 border-b border-border-default bg-bg-surface px-4 md:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setDrawerOpen(true)}
              className="-ml-1.5 rounded-md p-1.5 text-text-secondary hover:bg-bg-hover md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="truncate text-[16px] font-bold text-text-primary">{title}</h1>
          </div>
          <HeaderSearch />
        </header>
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
