import { useState } from 'react'
import { Flame, Trash2, User as UserIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { useAdminUser, useAdminUsers, useDeleteAdminUser } from '@/hooks/use-admin'
import { cn } from '@/lib/utils'
import type { AdminUserRow, AdminUserSort } from '@/types'

const SORTS: Array<{ value: AdminUserSort; label: string }> = [
  { value: 'name', label: 'Name' },
  { value: 'tasks_count', label: 'Tasks' },
  { value: 'current_streak', label: 'Streak' },
  { value: 'joined', label: 'Joined' },
]

function initials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('')
}

function formatDate(iso: string | null | undefined) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  })
}

export default function AdminUsersPage() {
  const [sort, setSort] = useState<AdminUserSort>('name')
  const [search, setSearch] = useState('')
  const [inspectId, setInspectId] = useState<number | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<AdminUserRow | null>(null)
  const { data: users, isLoading } = useAdminUsers(sort)
  const deleteUser = useDeleteAdminUser()

  const filtered = (users ?? []).filter(
    (u) =>
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase()),
  )

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[18px] font-extrabold tracking-tight text-text-primary">
            User Management
          </h2>
          <p className="mt-1 text-[13px] text-text-secondary">
            {filtered.length} of {users?.length ?? 0} users ·{' '}
            <span className="font-medium text-danger-text">
              Admins can read, modify, and delete any user&apos;s data
            </span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            placeholder="Search users…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-8 w-48 rounded-md border border-border-default bg-bg-surface px-3 text-[12px] text-text-primary placeholder:text-text-tertiary focus:border-primary-600 focus:outline-none"
          />
          <span className="text-[12px] text-text-tertiary">Sort:</span>
          {SORTS.map((s) => (
            <button
              key={s.value}
              type="button"
              onClick={() => setSort(s.value)}
              className={cn(
                'rounded-full border px-3 py-1 text-[12px] transition-colors',
                sort === s.value
                  ? 'border-admin-text bg-admin-bg font-semibold text-admin-text'
                  : 'border-border-default text-text-secondary hover:bg-bg-hover',
              )}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border-default bg-bg-surface">
        <div className="grid min-w-[820px] grid-cols-[2.2fr_90px_70px_70px_70px_70px_120px_110px] border-b border-border-default bg-bg-subtle">
          {['User', 'Role', 'Subjects', 'Tasks', 'Sessions', 'Streak', 'Joined', 'Actions'].map(
            (h) => (
              <div
                key={h}
                className="px-3 py-2 text-[11px] font-bold uppercase tracking-wide text-text-tertiary"
              >
                {h}
              </div>
            ),
          )}
        </div>

        {isLoading ? (
          <div className="space-y-2 p-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-10 rounded-md" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <p className="px-4 py-6 text-center text-[13px] text-text-tertiary">No users found.</p>
        ) : (
          filtered.map((u, idx) => (
            <div
              key={u.id}
              className={cn(
                'grid min-w-[820px] grid-cols-[2.2fr_90px_70px_70px_70px_70px_120px_110px] items-center transition-colors hover:bg-bg-hover',
                idx < filtered.length - 1 && 'border-b border-border-default',
              )}
            >
              <div className="flex items-center gap-2.5 px-3 py-2.5">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-50 text-[10px] font-bold text-primary-700">
                  {initials(u.name)}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-[13px] font-semibold text-text-primary">
                    {u.name}
                  </div>
                  <div className="truncate text-[11px] text-text-tertiary">{u.email}</div>
                </div>
              </div>
              <div className="px-3">
                <span
                  className={cn(
                    'rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide',
                    u.role === 'admin'
                      ? 'border-admin-border bg-admin-bg text-admin-text'
                      : 'border-border-default bg-bg-subtle text-text-secondary',
                  )}
                >
                  {u.role}
                </span>
              </div>
              <div className="px-3 font-mono text-[13px] text-text-primary">{u.subjects_count}</div>
              <div className="px-3 font-mono text-[13px] text-text-primary">{u.tasks_count}</div>
              <div className="px-3 font-mono text-[13px] text-text-primary">
                {u.study_sessions_count}
              </div>
              <div className="px-3">
                {u.current_streak > 0 ? (
                  <span className="inline-flex items-center gap-1">
                    <Flame className="h-3.5 w-3.5 text-[#EA580C]" />
                    <span className="text-[13px] font-semibold text-text-primary">
                      {u.current_streak}
                    </span>
                  </span>
                ) : (
                  <span className="text-[12px] text-text-disabled">—</span>
                )}
              </div>
              <div className="px-3 text-[12px] text-text-secondary">{formatDate(u.created_at)}</div>
              <div className="flex items-center gap-1.5 px-3">
                <button
                  type="button"
                  onClick={() => setInspectId(u.id)}
                  className="inline-flex items-center gap-1 rounded-md border border-border-default px-2 py-1 text-[11px] text-text-secondary hover:bg-bg-hover"
                >
                  <UserIcon className="h-3 w-3" />
                  View
                </button>
                {u.role !== 'admin' && (
                  <button
                    type="button"
                    aria-label={`Delete ${u.name}`}
                    onClick={() => setDeleteTarget(u)}
                    className="rounded-md p-1 text-text-tertiary hover:bg-danger-bg hover:text-danger-text"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <UserInspectDialog
        userId={inspectId}
        onClose={() => setInspectId(null)}
        onRequestDelete={(u) => {
          setInspectId(null)
          setDeleteTarget(u)
        }}
      />

      <Dialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>Delete user account?</DialogTitle>
            <DialogDescription>
              This will permanently delete <strong>{deleteTarget?.name}</strong> and cascade all
              their subjects, tasks, sessions, and Pomodoro history. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          {deleteTarget ? (
            <div className="rounded-md border border-danger-border bg-danger-bg px-3 py-2 text-[12px] font-semibold text-danger-text">
              {deleteTarget.subjects_count} subjects · {deleteTarget.tasks_count} tasks ·{' '}
              {deleteTarget.study_sessions_count} sessions · {deleteTarget.pomodoro_sessions_count}{' '}
              pomodoros
            </div>
          ) : null}
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={deleteUser.isPending}
              onClick={() => {
                if (!deleteTarget) return
                deleteUser.mutate(deleteTarget.id, {
                  onSuccess: () => setDeleteTarget(null),
                })
              }}
            >
              <Trash2 className="h-4 w-4" />
              Delete permanently
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function UserInspectDialog({
  userId,
  onClose,
  onRequestDelete,
}: {
  userId: number | null
  onClose: () => void
  onRequestDelete: (u: AdminUserRow) => void
}) {
  const { data, isLoading } = useAdminUser(userId)

  return (
    <Dialog open={userId !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>User Details</DialogTitle>
        </DialogHeader>
        {isLoading || !data ? (
          <div className="space-y-3">
            <Skeleton className="h-20 rounded-lg" />
            <Skeleton className="h-32 rounded-lg" />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-lg border border-border-default bg-bg-subtle p-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-50 text-[14px] font-bold text-primary-700">
                {initials(data.name)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-bold text-text-primary">{data.name}</div>
                <div className="truncate text-[12px] text-text-tertiary">{data.email}</div>
                <span
                  className={cn(
                    'mt-1 inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase',
                    data.role === 'admin'
                      ? 'border-admin-border bg-admin-bg text-admin-text'
                      : 'border-border-default bg-bg-surface text-text-secondary',
                  )}
                >
                  {data.role}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'Subjects', value: data.subjects_count },
                { label: 'Tasks', value: data.tasks_count },
                { label: 'Sessions', value: data.study_sessions_count },
                { label: 'Pomodoros', value: data.pomodoro_sessions_count },
                { label: 'Current Streak', value: `${data.current_streak}d` },
                { label: 'Longest Streak', value: `${data.longest_streak}d` },
              ].map((s) => (
                <div
                  key={s.label}
                  className="rounded-md border border-border-default bg-bg-subtle p-3"
                >
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-text-tertiary">
                    {s.label}
                  </div>
                  <div className="text-[16px] font-extrabold tracking-tight text-text-primary">
                    {s.value}
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-md border border-border-default bg-bg-subtle px-3 py-2 text-[12px] text-text-secondary">
              <div>Joined: <strong className="text-text-primary">{formatDate(data.created_at)}</strong></div>
              <div>Last login: <strong className="text-text-primary">{formatDate(data.last_login_at)}</strong></div>
              <div>Timezone: <strong className="text-text-primary">{data.timezone}</strong></div>
              <div>Daily goal: <strong className="text-text-primary">{data.daily_pomodoro_goal} min</strong></div>
            </div>

            {data.recent_tasks.length > 0 && (
              <div>
                <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-text-tertiary">
                  Recent tasks
                </div>
                <ul className="divide-y divide-border-default rounded-md border border-border-default bg-bg-surface">
                  {data.recent_tasks.slice(0, 5).map((t) => (
                    <li
                      key={t.id}
                      className="flex items-center justify-between px-3 py-1.5 text-[12px]"
                    >
                      <span
                        className={cn(
                          'truncate',
                          t.completed
                            ? 'text-text-tertiary line-through'
                            : 'text-text-primary',
                        )}
                      >
                        {t.title}
                      </span>
                      {t.subject ? (
                        <span
                          className="ml-2 shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold"
                          style={{
                            borderColor: t.subject.color,
                            color: t.subject.color,
                          }}
                        >
                          {t.subject.name}
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
        <DialogFooter>
          {data && data.role !== 'admin' ? (
            <Button
              variant="destructive"
              onClick={() =>
                onRequestDelete({
                  ...data,
                } as AdminUserRow)
              }
            >
              <Trash2 className="h-4 w-4" />
              Delete account
            </Button>
          ) : null}
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
