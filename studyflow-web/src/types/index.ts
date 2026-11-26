export type UserRole = 'user' | 'admin'

export interface User {
  id: number
  name: string
  email: string
  role: UserRole
  daily_pomodoro_goal: number
  timezone: string
  last_login_at: string | null
}

export interface Subject {
  id: number
  user_id: number
  name: string
  color: string
  tasks_count?: number
  created_at: string
  updated_at: string
}

export interface Tag {
  id: number
  user_id: number
  name: string
  created_at: string
}

export type Priority = 1 | 2 | 3

export interface Subtask {
  id: number
  task_id: number
  title: string
  completed: boolean
  created_at: string
  updated_at: string
}

export interface Task {
  id: number
  user_id: number
  subject_id: number | null
  title: string
  description: string | null
  priority: Priority | null
  due_date: string | null
  completed: boolean
  created_at: string
  updated_at: string
  subject?: Subject | null
  tags?: Tag[]
  subtasks?: Subtask[]
}

export const PRIORITY_COLORS: Record<Priority, string> = {
  1: '#EF4444',
  2: '#F59E0B',
  3: '#94A3B8',
}

export const PRIORITY_LABELS: Record<Priority, string> = {
  1: 'High',
  2: 'Medium',
  3: 'Low',
}

export type SmartList = 'inbox' | 'today' | 'this_week'

export interface StudySession {
  id: number
  user_id: number
  task_id: number
  start_time: string
  end_time: string
  completed: boolean
  created_at: string
  updated_at: string
  task?: (Pick<Task, 'id' | 'user_id' | 'subject_id' | 'title' | 'priority' | 'due_date' | 'completed'> & {
    subject?: Subject | null
  }) | null
}

export interface PomodoroSession {
  id: number
  user_id: number
  task_id: number
  duration_minutes: number
  started_at: string
  ended_at: string
  created_at: string
  task?: (Pick<Task, 'id' | 'user_id' | 'subject_id' | 'title' | 'priority' | 'due_date' | 'completed'> & {
    subject?: Subject | null
  }) | null
}

export interface StreakSummary {
  current_streak: number
  longest_streak: number
  today_minutes: number
  goal_minutes: number
  goal_met_today: boolean
}

export interface AdminUserRow {
  id: number
  name: string
  email: string
  role: UserRole
  daily_pomodoro_goal: number
  timezone: string
  last_login_at: string | null
  created_at: string
  subjects_count: number
  tasks_count: number
  study_sessions_count: number
  pomodoro_sessions_count: number
  current_streak: number
  longest_streak: number
}

export interface AdminUserDetail extends AdminUserRow {
  today_minutes: number
  goal_met_today: boolean
  subjects: Array<Pick<Subject, 'id' | 'name' | 'color' | 'created_at'> & { tasks_count: number }>
  recent_tasks: Array<
    Pick<Task, 'id' | 'subject_id' | 'title' | 'priority' | 'completed' | 'due_date' | 'updated_at'> & {
      subject?: Pick<Subject, 'id' | 'name' | 'color'> | null
    }
  >
  recent_sessions: Array<
    Pick<StudySession, 'id' | 'task_id' | 'start_time' | 'end_time' | 'completed'> & {
      task?: Pick<Task, 'id' | 'title' | 'subject_id'> | null
    }
  >
  recent_pomodoros: Array<
    Pick<PomodoroSession, 'id' | 'task_id' | 'duration_minutes' | 'started_at' | 'ended_at'> & {
      task?: Pick<Task, 'id' | 'title' | 'subject_id'> | null
    }
  >
}

export interface AdminStats {
  totals: {
    users: number
    admins: number
    students: number
    subjects: number
    tasks: number
    study_sessions: number
    pomodoro_sessions: number
  }
  last_7_days: {
    active_users: number
    sessions_created: number
    pomodoros_logged: number
    tasks_completed: number
  }
}

export type AdminUserSort = 'name' | 'tasks_count' | 'current_streak' | 'joined'

export const SUBJECT_COLORS = [
  '#4F46E5',
  '#7C3AED',
  '#E11D48',
  '#EA580C',
  '#D97706',
  '#0D9488',
  '#16A34A',
  '#0891B2',
] as const
