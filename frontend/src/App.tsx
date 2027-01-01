import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { I18nProvider } from './contexts/I18nContext';
import { PublicLayout } from './layouts/PublicLayout';
import { DashboardLayout } from './layouts/DashboardLayout';
import { LandingPage } from './pages/public/LandingPage';
import { LoginPage, RegisterPage } from './pages/public/AuthPages';
import {
  AboutPage,
  ContactPage,
  HowItWorksPage,
  PrivacyPage,
  PublicServicesPage,
  TermsPage,
} from './pages/public/InfoPages';
import {
  CustomerBookingDetailPage,
  CustomerBookingsPage,
  CustomerNewRequestPage,
  CustomerOverview,
  CustomerProfilePage,
  CustomerServicesPage,
} from './pages/customer/CustomerPages';
import {
  WorkerAssessmentsPage,
  WorkerJobsPage,
  WorkerLearningPage,
  WorkerOffersPage,
  WorkerOverview,
  WorkerProfilePage,
  WorkerWelfarePage,
} from './pages/worker/WorkerPages';
import {
  AdminAuditLogsPage,
  AdminBookingsPage,
  AdminDemandPage,
  AdminDisputesPage,
  AdminEquityPage,
  AdminLearningPage,
  AdminOverview,
  AdminVerificationsPage,
  AdminWelfarePage,
} from './pages/admin/AdminPages';
import { LoadingState } from './components/ui';
import { HelpBot } from './components/HelpBot';
import { UserRole } from './types';

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 10000 } },
});

const ProtectedRoute: React.FC<{ role: UserRole; children: React.ReactNode }> = ({ role, children }) => {
  const { user, loading } = useAuth();
  if (loading) return <LoadingState label="Checking session..." />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to={`/${user.role}`} replace />;
  return <>{children}</>;
};

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Website */}
              <Route element={<PublicLayout />}>
                <Route path="/" element={<LandingPage />} />
                <Route path="/services" element={<PublicServicesPage />} />
                <Route path="/how-it-works" element={<HowItWorksPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/privacy" element={<PrivacyPage />} />
                <Route path="/terms" element={<TermsPage />} />
              </Route>

              {/* Full-screen Split Auth Pages */}
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              {/* Customer Dashboard */}
              <Route
                path="/customer"
                element={
                  <ProtectedRoute role="customer">
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<CustomerOverview />} />
                <Route path="services" element={<CustomerServicesPage />} />
                <Route path="request" element={<CustomerNewRequestPage />} />
                <Route path="bookings" element={<CustomerBookingsPage />} />
                <Route path="bookings/:id" element={<CustomerBookingDetailPage />} />
                <Route path="profile" element={<CustomerProfilePage />} />
              </Route>

              {/* Worker Dashboard */}
              <Route
                path="/worker"
                element={
                  <ProtectedRoute role="worker">
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<WorkerOverview />} />
                <Route path="offers" element={<WorkerOffersPage />} />
                <Route path="jobs" element={<WorkerJobsPage />} />
                <Route path="assessments" element={<WorkerAssessmentsPage />} />
                <Route path="learning" element={<WorkerLearningPage />} />
                <Route path="welfare" element={<WorkerWelfarePage />} />
                <Route path="profile" element={<WorkerProfilePage />} />
              </Route>

              {/* Cooperative Admin Dashboard */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute role="admin">
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<AdminOverview />} />
                <Route path="verifications" element={<AdminVerificationsPage />} />
                <Route path="bookings" element={<AdminBookingsPage />} />
                <Route path="equity" element={<AdminEquityPage />} />
                <Route path="welfare" element={<AdminWelfarePage />} />
                <Route path="disputes" element={<AdminDisputesPage />} />
                <Route path="demand" element={<AdminDemandPage />} />
                <Route path="learning" element={<AdminLearningPage />} />
                <Route path="audit-logs" element={<AdminAuditLogsPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <HelpBot />
          </BrowserRouter>
        </AuthProvider>
      </I18nProvider>
    </QueryClientProvider>
  );
}

export default App;
