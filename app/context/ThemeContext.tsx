import { useEffect, useMemo, type ReactNode } from 'react';
import { ThemeContext, type Theme } from './useTheme';

const LOCKED_THEME: Theme = 'dark';

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  useEffect(() => {
    document.documentElement.classList.add('dark');
    document.documentElement.style.colorScheme = 'dark';
    window.localStorage.setItem('app-theme', LOCKED_THEME);
  }, []);

  const value = useMemo(
    () => ({
      theme: LOCKED_THEME,
      toggleTheme: () => {
        // Dark Obsidian Luxury (#050914) is locked per DESIGN.md v3.0
      },
    }),
    []
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};
