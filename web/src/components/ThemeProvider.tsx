'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { getSettings, updateSettings } from '@/lib/services/database';

type Theme = 'light' | 'dark';

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>('light');
  const [isLoaded, setIsLoaded] = useState(false);

  // Load theme from settings on mount
  useEffect(() => {
    async function loadTheme() {
      try {
        const settings = await getSettings();
        setThemeState(settings.theme);
      } catch (error) {
        console.error('Failed to load theme:', error);
      }
      setIsLoaded(true);
    }
    loadTheme();
  }, []);

  // Apply theme to document
  useEffect(() => {
    if (!isLoaded) return;
    
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme, isLoaded]);

  const setTheme = async (newTheme: Theme) => {
    setThemeState(newTheme);
    await updateSettings({ theme: newTheme });
  };

  const toggleTheme = () => {
    setTheme(theme === 'light' ? 'dark' : 'light');
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
