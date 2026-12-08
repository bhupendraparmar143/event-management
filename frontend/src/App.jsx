import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './features/auth/context/AuthContext';
import { ProtectedRoute } from './components/common/ProtectedRoute';
import { PublicOnlyRoute } from './components/common/PublicOnlyRoute';
import { DashboardLayout } from './layouts/DashboardLayout';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { SettingsPage } from './pages/dashboard/SettingsPage';
import { EventsListPage } from './pages/events/EventsListPage';
import { CreateEventPage } from './pages/events/CreateEventPage';
import { EditEventPage } from './pages/events/EditEventPage';
import { EventDetailPage } from './pages/events/EventDetailPage';
import { LandingPageBuilderPage } from './features/landingPage/components/LandingPageBuilderPage';
import { RegistrationFormBuilderPage } from './features/registrationForm/components/RegistrationFormBuilderPage';
import { TicketCategoriesPage } from './features/ticketCategory/components/TicketCategoriesPage';
import { PublicEventPage } from './pages/public/PublicEventPage';
import { RegistrationConfirmationPage } from './pages/public/RegistrationConfirmationPage';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ROUTES } from './constants/routes';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1
    }
  }
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path={ROUTES.HOME} element={<Navigate to={ROUTES.DASHBOARD} replace />} />
            <Route path={ROUTES.PUBLIC_EVENT} element={<PublicEventPage />} />
            <Route
              path={ROUTES.PUBLIC_CONFIRMATION}
              element={<RegistrationConfirmationPage />}
            />
            <Route path={ROUTES.ADMIN_LOGIN} element={<AdminLoginPage />} />
            <Route path={ROUTES.ADMIN_DASHBOARD} element={<AdminDashboardPage />} />

            <Route element={<PublicOnlyRoute />}>
              <Route path={ROUTES.LOGIN} element={<LoginPage />} />
              <Route path={ROUTES.REGISTER} element={<RegisterPage />} />
            </Route>

            <Route element={<ProtectedRoute />}>
              <Route element={<DashboardLayout />}>
                <Route path={ROUTES.DASHBOARD} element={<DashboardPage />} />
                <Route path={ROUTES.EVENTS} element={<EventsListPage />} />
                <Route path={ROUTES.EVENT_CREATE} element={<CreateEventPage />} />
                <Route path={ROUTES.EVENT_DETAIL} element={<EventDetailPage />} />
                <Route path={ROUTES.EVENT_EDIT} element={<EditEventPage />} />
                <Route
                  path={ROUTES.EVENT_LANDING_BUILDER}
                  element={<LandingPageBuilderPage />}
                />
                <Route
                  path={ROUTES.EVENT_FORM_BUILDER}
                  element={<RegistrationFormBuilderPage />}
                />
                <Route
                  path={ROUTES.EVENT_TICKETS}
                  element={<TicketCategoriesPage />}
                />
                <Route path={ROUTES.SETTINGS} element={<SettingsPage />} />
              </Route>
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3500,
            style: {
              borderRadius: '10px',
              background: '#0f172a',
              color: '#f8fafc',
              fontSize: '14px'
            }
          }}
        />
      </AuthProvider>
    </QueryClientProvider>
  );
}
