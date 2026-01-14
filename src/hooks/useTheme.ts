import { useState, useEffect, createContext, useContext } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type ColorMode = 'light' | 'dark' | 'system';

interface ThemeContextType {
  colorMode: ColorMode;
  effectiveColorMode: 'light' | 'dark';
  setColorMode: (mode: ColorMode) => void;
  isDark: boolean;
}

export const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const THEME_STORAGE_KEY = '@dutch_app_theme';

export function useThemeState() {
  const systemColorScheme = useColorScheme();
  const [colorMode, setColorModeState] = useState<ColorMode>('system');
  const [isLoaded, setIsLoaded] = useState(false);

  // Load saved theme preference
  useEffect(() => {
    AsyncStorage.getItem(THEME_STORAGE_KEY).then((saved) => {
      if (saved && (saved === 'light' || saved === 'dark' || saved === 'system')) {
        setColorModeState(saved as ColorMode);
      }
      setIsLoaded(true);
    });
  }, []);

  const setColorMode = (mode: ColorMode) => {
    setColorModeState(mode);
    AsyncStorage.setItem(THEME_STORAGE_KEY, mode);
  };

  const effectiveColorMode: 'light' | 'dark' =
    colorMode === 'system'
      ? systemColorScheme === 'dark'
        ? 'dark'
        : 'light'
      : colorMode;

  return {
    colorMode,
    effectiveColorMode,
    setColorMode,
    isDark: effectiveColorMode === 'dark',
    isLoaded,
  };
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
