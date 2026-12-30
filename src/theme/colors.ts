export interface ThemeColors {
  isDark: boolean;
  statusBarStyle: 'dark-content' | 'light-content';
  background: string;
  surface: string;
  surfaceMuted: string;
  border: string;
  divider: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  primary: string;
  primaryButton: string;
  primarySoft: string;
  primarySoftBorder: string;
  primaryMuted: string;
  warningBg: string;
  warningBorder: string;
  warningText: string;
  danger: string;
  dangerBg: string;
  inputBg: string;
  inputBorder: string;
  barInactive: string;
  barInactiveBorder: string;
  tabBarBg: string;
  tabInactive: string;
  toggleOff: string;
  pillBg: string;
  emergencyBg: string;
  selectedCardBg: string;
  backdrop: string;
  placeholder: string;
  accent: string;
  primaryLight: string;
  warningTextLegacy: string;
}

export const LIGHT_THEME: ThemeColors = {
  isDark: false,
  statusBarStyle: 'dark-content',
  background: '#F7F6F1',
  surface: '#FFFFFF',
  surfaceMuted: '#EFECE6',
  border: '#E5E3DC',
  divider: '#ECEAE3',
  text: '#121A18',
  textSecondary: '#5C6864',
  textMuted: '#6C7672',
  primary: '#0D6E62',
  primaryButton: '#0D6E62',
  primarySoft: '#E2EEEA',
  primarySoftBorder: '#BDD8D0',
  primaryMuted: '#7FAEA8',
  warningBg: '#F3E8D8',
  warningBorder: '#E3CEB0',
  warningText: '#A8530A',
  danger: '#DC2626',
  dangerBg: '#FEE2E2',
  inputBg: '#FFFFFF',
  inputBorder: '#DBD9D1',
  barInactive: '#EAE8E1',
  barInactiveBorder: '#DFDDD5',
  tabBarBg: '#FFFFFF',
  tabInactive: '#687370',
  toggleOff: '#D4D6D1',
  pillBg: '#ECEBE5',
  emergencyBg: '#F3E6DA',
  selectedCardBg: '#F3FAF8',
  backdrop: 'rgba(10, 18, 16, 0.65)',
  placeholder: '#8B9490',
  accent: '#2B8A72',
  primaryLight: '#E2EEEA',
  warningTextLegacy: '#92400E',
};

export const DARK_THEME: ThemeColors = {
  isDark: true,
  statusBarStyle: 'light-content',
  background: '#111614',
  surface: '#1A211E',
  surfaceMuted: '#242D29',
  border: '#2C3732',
  divider: '#252F2B',
  text: '#EDF2EF',
  textSecondary: '#A0B1AA',
  textMuted: '#7F918A',
  primary: '#36B3A2',
  primaryButton: '#0F7668',
  primarySoft: '#16332D',
  primarySoftBorder: '#245247',
  primaryMuted: '#28574F',
  warningBg: '#2F2314',
  warningBorder: '#573D1E',
  warningText: '#F5B864',
  danger: '#F87171',
  dangerBg: '#3A1C1C',
  inputBg: '#151B19',
  inputBorder: '#313D38',
  barInactive: '#252F2B',
  barInactiveBorder: '#323E39',
  tabBarBg: '#151B19',
  tabInactive: '#7E8F89',
  toggleOff: '#3A4540',
  pillBg: '#26302C',
  emergencyBg: '#362719',
  selectedCardBg: '#162C27',
  backdrop: 'rgba(0, 0, 0, 0.78)',
  placeholder: '#6E7D77',
  accent: '#36B3A2',
  primaryLight: '#16332D',
  warningTextLegacy: '#F5B864',
};

export const Colors = LIGHT_THEME;
