import { createContext, useContext } from 'react';
import type { ThemeId } from '@/theme/themes';

export interface ThemeContextValue {
  theme: ThemeId;
  setTheme: (theme: ThemeId) => void;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext);
  if (!value) {
    return { theme: 'midnight', setTheme: () => {} };
  }
  return value;
}
