import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from './i18n/LanguageContext';
import { ToastProvider } from './contexts/ToastContext';
import { AuthProvider } from './contexts/AuthContext';
import { LanguageModal } from './components/LanguageModal';
import { ProtectedRoute } from './components/ProtectedRoute';

import { LandingPage } from './pages/LandingPage';
import { AboutPage, ContactPage, PrivacyPage, TermsPage } from './pages/InfoPages';
import { EmergencyContactsPage } from './pages/EmergencyContactsPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { LiveMapPage } from './pages/LiveMapPage';
import { SafeRoutesPage } from './pages/SafeRoutesPage';
import { UserDashboardPage } from './pages/UserDashboardPage';
import { ReportWaterloggingPage } from './pages/ReportWaterloggingPage';
import { TrackReportsPage } from './pages/TrackReportsPage';
import { LiveHelpPage } from './pages/LiveHelpPage';
import { LiveHelpTrackerPage } from './pages/LiveHelpTrackerPage';
import { MyNeighbourhoodPage } from './pages/MyNeighbourhoodPage';
import { ProfilePage } from './pages/ProfilePage';
import { ResponderDashboardPage } from './pages/ResponderDashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

export const App: React.FC = () => {
  return (
    <LanguageProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <LanguageModal />
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/map" element={<LiveMapPage />} />
              <Route path="/routes" element={<SafeRoutesPage />} />
              <Route path="/emergency" element={<EmergencyContactsPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/terms" element={<TermsPage />} />

              {/* Authentication Routes */}
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/admin-login" element={<AdminLoginPage />} />

              {/* Protected Resident Routes */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <UserDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/report"
                element={
                  <ProtectedRoute>
                    <ReportWaterloggingPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/track-reports"
                element={
                  <ProtectedRoute>
                    <TrackReportsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/live-help"
                element={
                  <ProtectedRoute>
                    <LiveHelpPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/live-help/:id"
                element={
                  <ProtectedRoute>
                    <LiveHelpTrackerPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/neighbourhood"
                element={
                  <ProtectedRoute>
                    <MyNeighbourhoodPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />

              {/* Protected Responder Console */}
              <Route
                path="/responder"
                element={
                  <ProtectedRoute allowedRoles={['responder', 'admin']} redirectTo="/admin-login">
                    <ResponderDashboardPage />
                  </ProtectedRoute>
                }
              />

              {/* Protected Admin & Municipal Staff Console */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute
                    allowedRoles={['admin', 'municipal_staff']}
                    redirectTo="/admin-login"
                  >
                    <AdminDashboardPage />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </LanguageProvider>
  );
};

export default App;
