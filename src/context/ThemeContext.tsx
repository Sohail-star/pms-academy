import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

export type ThemeMode = 'light' | 'dark';

const THEME_STORAGE_KEY = 'pms-academy-theme';

interface ThemeContextValue {
  theme: ThemeMode;
  isDark: boolean;
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  syncDefaultTheme: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function getStoredTheme(): ThemeMode | null {
  if (typeof window === 'undefined') return null;
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'dark' || stored === 'light') {
      return stored;
    }
  } catch {
    // Ignore storage access restrictions
  }
  return null;
}

function applyThemeToDocument(mode: ThemeMode) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const isDark = mode === 'dark';
  root.classList.toggle('dark', isDark);
  root.style.colorScheme = isDark ? 'dark' : 'light';
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const initialStored = getStoredTheme();
  const hasExplicitPreferenceRef = useRef<boolean>(initialStored !== null);
  const [theme, setThemeState] = useState<ThemeMode>(initialStored ?? 'light');

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  const persistUserChoice = useCallback((mode: ThemeMode) => {
    hasExplicitPreferenceRef.current = true;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch {
      // Ignore storage access restrictions
    }
  }, []);

  const setTheme = useCallback(
    (mode: ThemeMode) => {
      persistUserChoice(mode);
      setThemeState(mode);
    },
    [persistUserChoice]
  );

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      persistUserChoice(next);
      return next;
    });
  }, [persistUserChoice]);

  const syncDefaultTheme = useCallback((mode: ThemeMode) => {
    if (!hasExplicitPreferenceRef.current && (mode === 'light' || mode === 'dark')) {
      setThemeState(mode);
    }
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isDark: theme === 'dark',
        setTheme,
        toggleTheme,
        syncDefaultTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}
