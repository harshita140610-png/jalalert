import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../i18n/LanguageContext';
import type { UserRole } from '../types/database';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
  redirectTo?: string;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  allowedRoles,
  redirectTo = '/login',
}) => {
  const { user, profile, role, loading } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F7FB]">
        <div className="text-center space-y-3">
          <div className="mx-auto w-9 h-9 rounded-full border-4 border-[#2878F0] border-t-transparent animate-spin" />
          <p className="text-sm font-medium text-[#64748B]">{t.common.loading}</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to={redirectTo} state={{ from: location.pathname }} replace />;
  }

  if (profile?.is_suspended) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F7FB] p-4">
        <div className="max-w-md rounded-2xl bg-white border border-[#E5484D]/30 p-6 text-center shadow-card">
          <h2 className="font-display text-lg font-bold text-[#9E1C20]">Account Suspended</h2>
          <p className="text-sm text-[#64748B] mt-2">{t.common.unauthorized}</p>
        </div>
      </div>
    );
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F7FB] p-4">
        <div className="max-w-md rounded-2xl bg-white border border-[#E8EDF4] p-6 text-center shadow-card">
          <h2 className="font-display text-lg font-bold text-[#182438]">{t.common.unauthorized}</h2>
          <p className="text-sm text-[#64748B] mt-2">
            Role required: {allowedRoles.join(', ')}
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
