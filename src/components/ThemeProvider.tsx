import React from 'react';
import { View } from 'react-native';
import { GluestackUIProvider } from '@gluestack-ui/themed';
import { config } from '@gluestack-ui/config';
import { ThemeContext, useThemeState } from '../hooks/useTheme';

interface ThemeProviderProps {
  children: React.ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const themeState = useThemeState();
  const { effectiveColorMode, colorMode, setColorMode, isDark, isLoaded } = themeState;

  // Don't render until theme is loaded to prevent flash
  if (!isLoaded) {
    return null;
  }

  return (
    <ThemeContext.Provider value={{ colorMode, effectiveColorMode, setColorMode, isDark }}>
      <GluestackUIProvider config={config} colorMode={effectiveColorMode}>
        <View className={effectiveColorMode === 'dark' ? 'dark flex-1' : 'flex-1'}>
          {children}
        </View>
      </GluestackUIProvider>
    </ThemeContext.Provider>
  );
}
