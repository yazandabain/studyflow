import { Navigate, Route, Routes } from 'react-router-dom'

import { Layout } from '@/components/layout'
import { ProtectedRoute } from '@/components/protected-route'
import AdminPage from '@/pages/admin'
import AdminUsersPage from '@/pages/admin-users'
import CalendarPage from '@/pages/calendar'
import DashboardPage from '@/pages/dashboard'
import InboxPage from '@/pages/inbox'
import LoginPage from '@/pages/login'
import PomodoroPage from '@/pages/pomodoro'
import SettingsPage from '@/pages/settings'
import SubjectDetailPage from '@/pages/subject-detail'
import SubjectsPage from '@/pages/subjects'
import TagsPage from '@/pages/tags'
import TasksPage from '@/pages/tasks'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/inbox" element={<InboxPage />} />
          <Route path="/subjects" element={<SubjectsPage />} />
          <Route path="/subjects/:id" element={<SubjectDetailPage />} />
          <Route path="/tasks" element={<TasksPage />} />
          <Route path="/tags" element={<TagsPage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/pomodoro" element={<PomodoroPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/admin/users" element={<AdminUsersPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}
