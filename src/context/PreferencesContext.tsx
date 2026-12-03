import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { UI_TEXT } from '../i18n/translations';
import { supabase } from '../supabaseClient';
import { AppLanguage, normalizePhoneDigits } from '../utils/validators';

export type AppTheme = 'light' | 'dark';

export interface CustomerSession {
  username?: string;
  email: string;
  phone: string;
  name?: string;
  loggedInAt: string;
}

const LANG_STORAGE_KEY = 'atara_boutique_lang_v1';
const THEME_STORAGE_KEY = 'atara_boutique_theme_v1';
const CUSTOMER_SESSION_KEY = 'atara_customer_session_v1';

interface PreferencesContextValue {
  lang: AppLanguage;
  isRtl: boolean;
  t: (typeof UI_TEXT)['he'] | (typeof UI_TEXT)['en'];
  toggleLanguage: () => void;
  setLanguage: (lang: AppLanguage) => void;
  theme: AppTheme;
  isDark: boolean;
  toggleTheme: () => void;
  customer: CustomerSession | null;
  isLoggedIn: boolean;
  isAuthModalOpen: boolean;
  openAuthModal: (onVerified?: () => void) => void;
  closeAuthModal: () => void;
  completeCustomerLogin: (session: Omit<CustomerSession, 'loggedInAt'>) => void;
  logoutCustomer: () => void;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export const PreferencesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<AppLanguage>(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'en' || saved === 'he') return saved;
    } catch {
      // ignore
    }
    return 'he';
  });

  const [theme, setThemeState] = useState<AppTheme>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore
    }
    return 'light';
  });

  // Strictly stored in sessionStorage only — auto-logs out when tab/browser closes
  const [customer, setCustomer] = useState<CustomerSession | null>(() => {
    try {
      const raw = window.sessionStorage.getItem(CUSTOMER_SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<CustomerSession>;
      if (parsed.email && (parsed.phone || parsed.username)) {
        return {
          username: parsed.username?.trim() || undefined,
          email: parsed.email.trim().toLowerCase(),
          phone: normalizePhoneDigits(parsed.phone || ''),
          name: parsed.name?.trim() || undefined,
          loggedInAt: parsed.loggedInAt || new Date().toISOString(),
        };
      }
    } catch {
      // ignore
    }
    return null;
  });

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const pendingAuthCallbackRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const dir = lang === 'he' ? 'rtl' : 'ltr';
    document.documentElement.dir = dir;
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore
    }
  }, [lang]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const setLanguage = useCallback((nextLang: AppLanguage) => {
    setLangState(nextLang);
  }, []);

  const toggleLanguage = useCallback(() => {
    setLangState((prev) => (prev === 'he' ? 'en' : 'he'));
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const openAuthModal = useCallback((onVerified?: () => void) => {
    pendingAuthCallbackRef.current = onVerified || null;
    setIsAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    pendingAuthCallbackRef.current = null;
    setIsAuthModalOpen(false);
  }, []);

  const completeCustomerLogin = useCallback(
    (payload: Omit<CustomerSession, 'loggedInAt'>) => {
      const session: CustomerSession = {
        username: payload.username?.trim() || undefined,
        email: payload.email.trim().toLowerCase(),
        phone: normalizePhoneDigits(payload.phone || ''),
        name: payload.name?.trim() || undefined,
        loggedInAt: new Date().toISOString(),
      };
      setCustomer(session);
      try {
        window.sessionStorage.setItem(CUSTOMER_SESSION_KEY, JSON.stringify(session));
      } catch {
        // ignore
      }
      setIsAuthModalOpen(false);
      const cb = pendingAuthCallbackRef.current;
      pendingAuthCallbackRef.current = null;
      if (cb) cb();
    },
    []
  );

  const logoutCustomer = useCallback(() => {
    setCustomer(null);
    try {
      window.sessionStorage.removeItem(CUSTOMER_SESSION_KEY);
    } catch {
      // ignore
    }
    if (supabase) {
      void supabase.auth.signOut();
    }
  }, []);

  return (
    <PreferencesContext.Provider
      value={{
        lang,
        isRtl: lang === 'he',
        t: UI_TEXT[lang],
        toggleLanguage,
        setLanguage,
        theme,
        isDark: theme === 'dark',
        toggleTheme,
        customer,
        isLoggedIn: Boolean(customer),
        isAuthModalOpen,
        openAuthModal,
        closeAuthModal,
        completeCustomerLogin,
        logoutCustomer,
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
};

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error('usePreferences must be used inside PreferencesProvider');
  }
  return ctx;
}
