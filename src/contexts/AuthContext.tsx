import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, requireSupabase, supabase } from '../lib/supabase';
import type { Language, LocationType, Profile, UserRole } from '../types/database';

export interface RegisterPayload {
  fullName: string;
  mobile: string;
  email: string;
  password: string;
  preferredLanguage: Language;
  district: string;
  locationType: LocationType;
  wardNumber: number | null;
  villageName: string;
  gramPanchayat: string;
  blockName: string;
  locality: string;
  pinCode: string;
}

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  role: UserRole;
  loading: boolean;
  isConfigured: boolean;
  refreshProfile: () => Promise<Profile | null>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signInStaffPortal: (email: string, password: string) => Promise<Profile>;
  sendMobileOtp: (mobileE164: string) => Promise<void>;
  verifyMobileOtp: (mobileE164: string, token: string) => Promise<void>;
  signUpResident: (payload: RegisterPayload) => Promise<{ needsEmailConfirm: boolean }>;
  sendPasswordReset: (email: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);

  const fetchProfile = useCallback(async (uid: string): Promise<Profile | null> => {
    if (!supabase) return null;
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', uid)
      .maybeSingle();

    if (error) {
      console.error('Failed to load profile:', error.message);
      return null;
    }
    const loaded = (data as Profile | null) ?? null;
    setProfile(loaded);
    return loaded;
  }, []);

  const refreshProfile = useCallback(async (): Promise<Profile | null> => {
    if (!user) return null;
    return await fetchProfile(user.id);
  }, [user, fetchProfile]);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setUser(data.session?.user ?? null);
      if (data.session?.user) {
        await fetchProfile(data.session.user.id);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      if (nextSession?.user) {
        void fetchProfile(nextSession.user.id);
      } else {
        setProfile(null);
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [fetchProfile]);

  const signInWithEmail = async (email: string, password: string) => {
    const client = requireSupabase();
    const { data, error } = await client.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw error;
    if (data.user) {
      const p = await fetchProfile(data.user.id);
      if (p?.is_suspended) {
        await client.auth.signOut();
        throw new Error('This account has been suspended by an administrator.');
      }
    }
  };

  const signInStaffPortal = async (email: string, password: string): Promise<Profile> => {
    const client = requireSupabase();
    const { data, error } = await client.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw error;
    if (!data.user) throw new Error('Authentication failed.');

    const p = await fetchProfile(data.user.id);
    if (!p || p.is_suspended) {
      await client.auth.signOut();
      throw new Error('Account is unavailable or suspended.');
    }
    if (!['admin', 'municipal_staff', 'responder'].includes(p.role)) {
      await client.auth.signOut();
      throw new Error('Access denied: this portal is restricted to provisioned administrators, municipal staff, and responders.');
    }
    return p;
  };

  const sendMobileOtp = async (mobileE164: string) => {
    const client = requireSupabase();
    const { error } = await client.auth.signInWithOtp({ phone: mobileE164 });
    if (error) throw error;
  };

  const verifyMobileOtp = async (mobileE164: string, token: string) => {
    const client = requireSupabase();
    const { data, error } = await client.auth.verifyOtp({
      phone: mobileE164,
      token: token.trim(),
      type: 'sms',
    });
    if (error) throw error;
    if (data.user) {
      await fetchProfile(data.user.id);
    }
  };

  const signUpResident = async (payload: RegisterPayload): Promise<{ needsEmailConfirm: boolean }> => {
    const client = requireSupabase();
    const { data, error } = await client.auth.signUp({
      email: payload.email.trim(),
      password: payload.password,
      options: {
        data: {
          full_name: payload.fullName.trim(),
          mobile: payload.mobile.trim(),
          preferred_language: payload.preferredLanguage,
          district: payload.district,
          location_type: payload.locationType,
          ward_number: payload.wardNumber ? String(payload.wardNumber) : '',
          village_name: payload.villageName.trim(),
          gram_panchayat: payload.gramPanchayat.trim(),
          block_name: payload.blockName.trim(),
          locality: payload.locality.trim(),
          pin_code: payload.pinCode.trim(),
        },
      },
    });
    if (error) throw error;
    return { needsEmailConfirm: !data.session };
  };

  const sendPasswordReset = async (email: string) => {
    const client = requireSupabase();
    const redirectTo = `${window.location.origin}/profile`;
    const { error } = await client.auth.resetPasswordForEmail(email.trim(), { redirectTo });
    if (error) throw error;
  };

  const updatePassword = async (newPassword: string) => {
    const client = requireSupabase();
    const { error } = await client.auth.updateUser({ password: newPassword });
    if (error) throw error;
  };

  const signOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setProfile(null);
    setSession(null);
    setUser(null);
  };

  const role: UserRole = profile?.role ?? 'user';

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        profile,
        role,
        loading,
        isConfigured: isSupabaseConfigured,
        refreshProfile,
        signInWithEmail,
        signInStaffPortal,
        sendMobileOtp,
        verifyMobileOtp,
        signUpResident,
        sendPasswordReset,
        updatePassword,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
