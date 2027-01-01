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
import { ShieldAlert, Lock } from 'lucide-react';
import { Button, LoadingState } from './components/ui';
import { HelpBot } from './components/HelpBot';
import { FallingPetals } from './components/FallingPetals';
import { NotFoundPage } from './pages/public/NotFoundPage';
import { UserRole } from './types';

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 10000 } },
});

const AccessErrorScreen: React.FC<{
  code: '401' | '403';
  title: string;
  message: string;
  primaryLabel: string;
  primaryTo: string;
  onSignOut?: () => void;
}> = ({ code, title, message, primaryLabel, primaryTo, onSignOut }) => (
  <div className="paper-bg relative flex min-h-screen items-center justify-center overflow-hidden p-6">
    <FallingPetals count={14} />

    <div className="animate-fade-in-up relative z-10 w-full max-w-md rounded-2xl border border-red-200/90 bg-white/95 p-8 text-center shadow-[0_18px_46px_rgba(28,25,23,0.09)] backdrop-blur-sm">
      <div className="relative mx-auto mb-5 flex h-16 w-16 items-center justify-center">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-2xl bg-red-400/20" />
        <div className="animate-lock-shake relative flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-600 ring-1 ring-red-200">
          {code === '401' ? <Lock className="h-7 w-7" /> : <ShieldAlert className="h-7 w-7" />}
        </div>
      </div>

      <p
        className="animate-fade-in-up text-xs font-bold uppercase tracking-[0.2em] text-red-600"
        style={{ animationDelay: '100ms' }}
      >
        Error {code}
      </p>
      <h1
        className="animate-fade-in-up font-display mt-2 text-2xl font-semibold text-[#1C1917]"
        style={{ animationDelay: '180ms' }}
      >
        {title}
      </h1>
      <p
        className="animate-fade-in-up mt-2.5 text-sm leading-relaxed text-[#57534E]"
        style={{ animationDelay: '260ms' }}
      >
        {message}
      </p>
      <div
        className="animate-fade-in-up mt-6 flex flex-wrap justify-center gap-2.5"
        style={{ animationDelay: '340ms' }}
      >
        <a href={primaryTo}>
          <Button>{primaryLabel}</Button>
        </a>
        {onSignOut ? (
          <Button variant="outline" onClick={onSignOut}>Sign Out</Button>
        ) : (
          <a href="/">
            <Button variant="outline">Back to Home</Button>
          </a>
        )}
      </div>
    </div>
  </div>
);

const ProtectedRoute: React.FC<{ role: UserRole; children: React.ReactNode }> = ({ role, children }) => {
  const { user, loading, logout } = useAuth();
  if (loading) return <LoadingState label="Checking session..." />;
  if (!user) {
    return (
      <AccessErrorScreen
        code="401"
        title="Authentication Required"
        message={`You cannot access /${role} without signing in first. Please log in with an authorized ${role} account.`}
        primaryLabel="Go to Login"
        primaryTo="/login"
      />
    );
  }
  if (user.role !== role) {
    return (
      <AccessErrorScreen
        code="403"
        title="Access Denied"
        message={`Your current account (${user.role}) does not have permission to open /${role}. Only authorized ${role} accounts are allowed.`}
        primaryLabel="Go to My Dashboard"
        primaryTo={`/${user.role}`}
        onSignOut={logout}
      />
    );
  }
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

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
            <HelpBot />
          </BrowserRouter>
        </AuthProvider>
      </I18nProvider>
    </QueryClientProvider>
  );
}

export default App;
