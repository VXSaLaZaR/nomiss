import { useLayoutEffect, useMemo, useState, useCallback, type ReactNode } from 'react';
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { ThemeContext, type ThemeContextValue } from '@/theme/useTheme';
import type { ThemeId } from '@/theme/themes';

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>('midnight');

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    if (!Capacitor.isNativePlatform()) return;
    const style = theme === 'light' ? SystemBarsStyle.Light : SystemBarsStyle.Dark;
    void SystemBars.setStyle({ style });
  }, [theme]);

  const setTheme = useCallback((next: ThemeId) => {
    document.documentElement.dataset.theme = next;
    setThemeState(next);
  }, []);

  const value = useMemo<ThemeContextValue>(() => ({ theme, setTheme }), [theme, setTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
