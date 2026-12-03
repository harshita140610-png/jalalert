import React, { createContext, useContext, useEffect, useState } from 'react';
import { en, type TranslationDict } from './en';
import { hi } from './hi';
import type { Language } from '../types/database';
import { supabase } from '../lib/supabase';

const LANG_STORAGE_KEY = 'jalalert_language';
const LANG_CHOSEN_KEY = 'jalalert_language_chosen';

interface LanguageContextValue {
  language: Language;
  t: TranslationDict;
  setLanguage: (lang: Language, syncProfileUserId?: string) => void;
  showFirstVisitModal: boolean;
  confirmFirstVisitLanguage: (lang: Language) => void;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem(LANG_STORAGE_KEY) : null;
    return saved === 'hi' ? 'hi' : 'en';
  });

  const [showFirstVisitModal, setShowFirstVisitModal] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return !localStorage.getItem(LANG_CHOSEN_KEY);
  });

  useEffect(() => {
    document.documentElement.lang = language === 'hi' ? 'hi' : 'en';
  }, [language]);

  const setLanguage = (lang: Language, syncProfileUserId?: string) => {
    const safeLang: Language = lang === 'hi' ? 'hi' : 'en';
    setLanguageState(safeLang);
    localStorage.setItem(LANG_STORAGE_KEY, safeLang);
    localStorage.setItem(LANG_CHOSEN_KEY, '1');

    if (syncProfileUserId && supabase) {
      void supabase
        .from('profiles')
        .update({ preferred_language: safeLang })
        .eq('id', syncProfileUserId);
    }
  };

  const confirmFirstVisitLanguage = (lang: Language) => {
    setLanguage(lang);
    setShowFirstVisitModal(false);
  };

  const t = language === 'hi' ? hi : en;

  return (
    <LanguageContext.Provider
      value={{
        language,
        t,
        setLanguage,
        showFirstVisitModal,
        confirmFirstVisitLanguage,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return ctx;
}
