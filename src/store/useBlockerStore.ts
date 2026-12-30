import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { LanguageCode, TRANSLATIONS, TranslationStrings } from '../i18n/translations';
import {
  BlockRule,
  InstalledApp,
  NativeBlocker,
  NativeSettings,
  PermissionStatus,
  SaveRuleInput,
  StatsSummary,
} from '../native/NativeBlocker';

const KEY_LANGUAGE = '@timeprotector/language';
const KEY_ONBOARDING_DONE = '@timeprotector/onboarding_done';
const KEY_USER_NAME = '@timeprotector/user_name';
const KEY_DARK_MODE = '@timeprotector/dark_mode';

interface BlockerState {
  rules: BlockRule[];
  installedApps: InstalledApp[];
  appsLoading: boolean;
  permissions: PermissionStatus;
  settings: NativeSettings;
  stats: StatsSummary;
  language: LanguageCode;
  userName: string;
  darkMode: boolean;
  onboardingCompleted: boolean;
  manufacturer: string;
  hydrated: boolean;
  pendingEmergencyPackage: string | null;

  hydrate: () => Promise<void>;
  refreshAll: () => Promise<void>;
  loadInstalledApps: () => Promise<void>;
  saveRule: (input: SaveRuleInput) => Promise<void>;
  toggleRule: (packageName: string, enabled: boolean) => Promise<void>;
  deleteRule: (packageName: string) => Promise<void>;
  setStrictMode: (enabled: boolean) => Promise<void>;
  setEmergencyLimit: (limit: number) => Promise<void>;
  triggerEmergencyUnlock: (packageName: string) => Promise<boolean>;
  setLanguage: (lang: LanguageCode) => Promise<void>;
  setUserName: (name: string) => Promise<void>;
  setDarkMode: (enabled: boolean) => Promise<void>;
  completeOnboarding: () => Promise<void>;
  clearPendingEmergencyPackage: () => void;
  t: () => TranslationStrings;
}

const DEFAULT_PERMISSIONS: PermissionStatus = {
  accessibilityEnabled: false,
  overlayEnabled: false,
  notificationsEnabled: true,
  exactAlarmsEnabled: true,
  batteryOptimizationIgnored: false,
  deviceAdminEnabled: false,
};

const DEFAULT_SETTINGS: NativeSettings = {
  strictModeEnabled: false,
  emergencyUnlockDailyLimit: 2,
  remainingEmergencyUnlocksToday: 2,
};

const DEFAULT_STATS: StatsSummary = {
  todayAttempts: 0,
  totalAttempts: 0,
  estimatedMinutesSaved: 0,
  streakDays: 0,
  perApp: [],
};

export const useBlockerStore = create<BlockerState>((set, get) => ({
  rules: [],
  installedApps: [],
  appsLoading: false,
  permissions: DEFAULT_PERMISSIONS,
  settings: DEFAULT_SETTINGS,
  stats: DEFAULT_STATS,
  language: 'en',
  userName: '',
  darkMode: false,
  onboardingCompleted: false,
  manufacturer: 'Android',
  hydrated: false,
  pendingEmergencyPackage: null,

  hydrate: async () => {
    try {
      const [savedLang, savedOnboarding, savedName, savedDark] =
        await Promise.all([
          AsyncStorage.getItem(KEY_LANGUAGE),
          AsyncStorage.getItem(KEY_ONBOARDING_DONE),
          AsyncStorage.getItem(KEY_USER_NAME),
          AsyncStorage.getItem(KEY_DARK_MODE),
        ]);
      const lang: LanguageCode =
        savedLang === 'am' || savedLang === 'om' ? savedLang : 'en';
      set({
        language: lang,
        onboardingCompleted: savedOnboarding === 'true',
        userName: savedName ?? '',
        darkMode: savedDark === 'true',
      });
    } catch {
      // Ignore storage read errors on first launch
    }
    await get().refreshAll();
    try {
      const mfg = await NativeBlocker.getDeviceManufacturer();
      set({ manufacturer: mfg });
    } catch {
      // Running in Jest or non-Android test environment
    }
    set({ hydrated: true });
  },

  refreshAll: async () => {
    try {
      const [rules, permissions, settings, stats, pendingPkg] = await Promise.all([
        NativeBlocker.getRules(),
        NativeBlocker.getPermissionStatus(),
        NativeBlocker.getSettings(),
        NativeBlocker.getStats(),
        NativeBlocker.consumePendingEmergencyPackage(),
      ]);
      set(state => ({
        rules,
        permissions,
        settings,
        stats,
        pendingEmergencyPackage: pendingPkg ?? state.pendingEmergencyPackage,
      }));
    } catch {
      // Ignore if native module isn't present (e.g. Jest unit test)
    }
  },

  loadInstalledApps: async () => {
    if (get().appsLoading) {
      return;
    }
    set({ appsLoading: true });
    try {
      const installedApps = await NativeBlocker.getInstalledApps();
      set({ installedApps });
    } finally {
      set({ appsLoading: false });
    }
  },

  saveRule: async input => {
    await NativeBlocker.saveRule(input);
    await get().refreshAll();
  },

  toggleRule: async (packageName, enabled) => {
    await NativeBlocker.setRuleEnabled(packageName, enabled);
    await get().refreshAll();
  },

  deleteRule: async packageName => {
    await NativeBlocker.deleteRule(packageName);
    await get().refreshAll();
  },

  setStrictMode: async enabled => {
    await NativeBlocker.setStrictMode(enabled);
    await get().refreshAll();
  },

  setEmergencyLimit: async limit => {
    await NativeBlocker.setEmergencyUnlockDailyLimit(limit);
    await get().refreshAll();
  },

  triggerEmergencyUnlock: async packageName => {
    const ok = await NativeBlocker.triggerEmergencyUnlock(packageName);
    await get().refreshAll();
    return ok;
  },

  setLanguage: async lang => {
    set({ language: lang });
    await AsyncStorage.setItem(KEY_LANGUAGE, lang);
  },

  setUserName: async name => {
    const clean = name.trim();
    set({ userName: clean });
    await AsyncStorage.setItem(KEY_USER_NAME, clean);
  },

  setDarkMode: async enabled => {
    set({ darkMode: enabled });
    await AsyncStorage.setItem(KEY_DARK_MODE, enabled ? 'true' : 'false');
  },

  completeOnboarding: async () => {
    set({ onboardingCompleted: true });
    await AsyncStorage.setItem(KEY_ONBOARDING_DONE, 'true');
  },

  clearPendingEmergencyPackage: () => set({ pendingEmergencyPackage: null }),

  t: () => TRANSLATIONS[get().language],
}));

