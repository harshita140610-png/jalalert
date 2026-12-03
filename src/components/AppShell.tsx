import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Compass,
  Droplets,
  FileText,
  Globe2,
  Home,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Map as MapIcon,
  MapPin,
  PhoneCall,
  Radio,
  Route,
  Settings,
  Shield,
  User as UserIcon,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useLanguage } from '../i18n/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import type { AppNotification } from '../types/database';

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { language, setLanguage, t } = useLanguage();
  const { user, profile, role, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  useEffect(() => {
    if (!supabase || !user) return;
    const loadNotifs = async () => {
      if (!supabase) return;
      const { data } = await supabase
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(12);
      const list = (data as AppNotification[]) ?? [];
      setNotifications(list);
      setUnreadCount(list.filter((n) => !n.is_read && n.user_id === user.id).length);
    };

    void loadNotifs();

    const channel = supabase
      .channel(`notif-bell-${user.id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications' },
        () => {
          void loadNotifs();
        }
      )
      .subscribe();

    return () => {
      void supabase?.removeChannel(channel);
    };
  }, [user]);

  const markAllRead = async () => {
    if (!supabase || !user) return;
    await supabase.from('notifications').update({ is_read: true }).eq('user_id', user.id).eq('is_read', false);
    setNotifications((prev) => prev.map((n) => (n.user_id === user.id ? { ...n, is_read: true } : n)));
    setUnreadCount(0);
  };

  const sidebarItems = [
    { to: '/dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
    { to: '/map', label: t.nav.liveMap, icon: MapIcon },
    { to: '/report', label: t.nav.reportWaterlogging, icon: Droplets },
    { to: '/live-help', label: t.nav.liveHelp, icon: LifeBuoy },
    { to: '/neighbourhood', label: t.nav.myNeighbourhood, icon: Compass },
    { to: '/routes', label: t.nav.safeRoutes, icon: Route },
    { to: '/track-reports', label: t.nav.trackReports, icon: FileText },
    { to: '/emergency', label: t.nav.emergencyContacts, icon: PhoneCall },
    { to: '/profile', label: t.nav.profile, icon: UserIcon },
    { to: '/profile?tab=settings', label: t.nav.settings, icon: Settings },
  ];

  const mobileBottomItems = [
    { to: '/dashboard', label: t.nav.home, icon: Home },
    { to: '/map', label: t.nav.liveMap, icon: MapPin },
    { to: '/report', label: t.nav.reportShort, icon: Droplets },
    { to: '/live-help', label: t.nav.liveHelp, icon: LifeBuoy },
    { to: '/profile', label: t.nav.profile, icon: UserIcon },
  ];

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-[#F4F7FB] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 lg:w-72 md:flex-col md:fixed md:inset-y-0 bg-[#0B1730] text-slate-200 border-r border-white/10 z-30">
        <div className="p-5 border-b border-white/10">
          <Link to="/">
            <BrandLogo variant="horizontal-dark" />
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to.split('?')[0] && !item.to.includes('?tab=');
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? 'bg-[#2878F0] text-white shadow-sm'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}

          {(role === 'responder' || role === 'admin') && (
            <div className="pt-3 mt-3 border-t border-white/10">
              <Link
                to="/responder"
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  location.pathname === '/responder'
                    ? 'bg-[#35C6D9] text-[#0B1730]'
                    : 'text-[#35C6D9] hover:bg-white/10'
                }`}
              >
                <Radio className="w-4 h-4 shrink-0" />
                <span>{t.nav.responderConsole}</span>
              </Link>
            </div>
          )}

          {(role === 'admin' || role === 'municipal_staff') && (
            <div className="pt-1">
              <Link
                to="/admin"
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  location.pathname === '/admin'
                    ? 'bg-[#E7B93E] text-[#0B1730]'
                    : 'text-[#E7B93E] hover:bg-white/10'
                }`}
              >
                <Shield className="w-4 h-4 shrink-0" />
                <span>{t.nav.adminConsole}</span>
              </Link>
            </div>
          )}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2">
          <button
            type="button"
            onClick={() => setLanguage(language === 'en' ? 'hi' : 'en', user?.id)}
            className="w-full flex items-center justify-between rounded-xl bg-white/5 hover:bg-white/10 px-3 py-2 text-xs font-semibold text-slate-200 transition"
          >
            <span className="inline-flex items-center gap-2">
              <Globe2 className="w-3.5 h-3.5 text-[#35C6D9]" />
              {language === 'en' ? 'English' : 'हिन्दी'}
            </span>
            <span className="text-[#35C6D9]">{language === 'en' ? 'हिन्दी' : 'EN'}</span>
          </button>

          {user && (
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-[#E5484D]/20 hover:text-white transition"
            >
              <LogOut className="w-4 h-4" />
              <span>{t.nav.logout}</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 md:pl-64 lg:pl-72 flex flex-col min-w-0 pb-20 md:pb-0">
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-[#E8EDF4] px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 md:hidden">
            <Link to="/">
              <BrandLogo variant="icon" />
            </Link>
            <span className="font-display font-bold text-[#0B1730] text-base">{t.brand.fullTitle}</span>
          </div>

          <div className="hidden md:flex items-center gap-2 text-xs text-[#64748B]">
            <span className="font-semibold text-[#182438]">
              {profile?.full_name || user?.email || t.brand.fullTitle}
            </span>
            {profile?.locality && (
              <span className="rounded-full bg-[#F4F7FB] border border-[#E8EDF4] px-2.5 py-0.5">
                {profile.locality}
                {profile.ward_number ? ` • W-${profile.ward_number}` : ''}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5 relative">
            <button
              type="button"
              onClick={() => setLanguage(language === 'en' ? 'hi' : 'en', user?.id)}
              className="md:hidden rounded-lg border border-[#E8EDF4] bg-[#F4F7FB] px-2.5 py-1.5 text-xs font-bold text-[#182438]"
            >
              {language === 'en' ? 'हिन्दी' : 'EN'}
            </button>

            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              className="relative rounded-xl border border-[#E8EDF4] bg-[#F4F7FB] p-2 text-[#182438] hover:border-[#2878F0] transition"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 h-4 min-w-[16px] rounded-full bg-[#E5484D] px-1 text-[10px] font-bold text-white flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-12 w-80 sm:w-96 rounded-2xl border border-[#E8EDF4] bg-white shadow-elevated p-4 z-50">
                <div className="flex items-center justify-between pb-2.5 border-b border-[#E8EDF4]">
                  <span className="font-display font-bold text-sm text-[#182438]">
                    {language === 'hi' ? 'सूचनाएँ' : 'Notifications'}
                  </span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() => void markAllRead()}
                      className="text-xs font-semibold text-[#2878F0] hover:underline"
                    >
                      {language === 'hi' ? 'सभी पढ़ा हुआ चिह्नित करें' : 'Mark all read'}
                    </button>
                  )}
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-[#E8EDF4] mt-2">
                  {notifications.length === 0 ? (
                    <p className="py-6 text-center text-xs text-[#64748B]">{t.common.empty}</p>
                  ) : (
                    notifications.map((n) => (
                      <div key={n.id} className="py-2.5 text-xs">
                        <div className="font-semibold text-[#182438]">
                          {language === 'hi' && n.title_hi ? n.title_hi : n.title_en}
                        </div>
                        <div className="text-[#64748B] mt-0.5">
                          {language === 'hi' && n.body_hi ? n.body_hi : n.body_en}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-1">
                          {new Date(n.created_at).toLocaleString()}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>

      {/* Mobile Bottom Navigation (5 items) */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#E8EDF4] grid grid-cols-5 h-16 px-1 shadow-elevated"
      >
        {mobileBottomItems.map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition ${
                active ? 'text-[#2878F0]' : 'text-[#64748B]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="truncate max-w-[66px]">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
};
