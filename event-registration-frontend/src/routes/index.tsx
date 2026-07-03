import { Routes, Route } from 'react-router-dom'
import AppLayout from '../components/layout/AppLayout'
import ProtectedRoute from './ProtectedRoute'

import { lazy, Suspense } from 'react'
import Spinner from '../components/ui/Spinner'

const LandingPage = lazy(() => import('../pages/public/LandingPage'))
const EventDetailPage = lazy(() => import('../pages/public/EventDetailPage'))
const LoginPage = lazy(() => import('../pages/public/LoginPage'))
const RegisterPage = lazy(() => import('../pages/public/RegisterPage'))
const NotFoundPage = lazy(() => import('../pages/public/NotFoundPage'))
const DashboardPage = lazy(() => import('../pages/user/DashboardPage'))
const ProfilePage = lazy(() => import('../pages/user/ProfilePage'))
const NotificationsPage = lazy(() => import('../pages/user/NotificationsPage'))
const MyEventsPage = lazy(() => import('../pages/organizer/MyEventsPage'))
const CreateEventPage = lazy(() => import('../pages/organizer/CreateEventPage'))
const EditEventPage = lazy(() => import('../pages/organizer/EditEventPage'))
const EventAnalyticsPage = lazy(() => import('../pages/organizer/EventAnalyticsPage'))
const EventRegistrationsPage = lazy(() => import('../pages/organizer/EventRegistrationsPage'))
const SystemAnalyticsPage = lazy(() => import('../pages/admin/SystemAnalyticsPage'))
const EmailTemplatesPage = lazy(() => import('../pages/admin/EmailTemplatesPage'))
const UsersPage = lazy(() => import('../pages/admin/UsersPage'))

function LazyPage(Component: React.LazyExoticComponent<any>) {
  return (
    <Suspense fallback={<div className="flex justify-center p-12"><Spinner size="lg" /></div>}>
      <Component />
    </Suspense>
  )
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        {/* Public */}
        <Route path="/" element={LazyPage(LandingPage)} />
        <Route path="/events/:id" element={LazyPage(EventDetailPage)} />
        <Route path="/login" element={LazyPage(LoginPage)} />
        <Route path="/register" element={LazyPage(RegisterPage)} />

        {/* Authenticated */}
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={LazyPage(DashboardPage)} />
          <Route path="/profile" element={LazyPage(ProfilePage)} />
          <Route path="/notifications" element={LazyPage(NotificationsPage)} />
        </Route>

        {/* Organizer */}
        <Route element={<ProtectedRoute roles={['ORGANIZER', 'ADMIN']} />}>
          <Route path="/organizer/events" element={LazyPage(MyEventsPage)} />
          <Route path="/organizer/events/new" element={LazyPage(CreateEventPage)} />
          <Route path="/organizer/events/:id/edit" element={LazyPage(EditEventPage)} />
          <Route path="/organizer/events/:id/analytics" element={LazyPage(EventAnalyticsPage)} />
          <Route path="/organizer/events/:id/registrations" element={LazyPage(EventRegistrationsPage)} />
        </Route>

        {/* Admin */}
        <Route element={<ProtectedRoute roles={['ADMIN']} />}>
          <Route path="/admin/system" element={LazyPage(SystemAnalyticsPage)} />
          <Route path="/admin/email-templates" element={LazyPage(EmailTemplatesPage)} />
          <Route path="/admin/users" element={LazyPage(UsersPage)} />
        </Route>

        <Route path="*" element={LazyPage(NotFoundPage)} />
      </Route>
    </Routes>
  )
}
