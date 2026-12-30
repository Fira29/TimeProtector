import { useBlockerStore } from '../store/useBlockerStore';
import { DARK_THEME, LIGHT_THEME, ThemeColors } from './colors';

export function useTheme(): { colors: ThemeColors; isDark: boolean } {
  const isDark = useBlockerStore(s => s.darkMode);
  return {
    colors: isDark ? DARK_THEME : LIGHT_THEME,
    isDark,
  };
}
