import { NativeModules, PermissionsAndroid, Platform } from 'react-native';

export interface BlockRule {
  packageName: string;
  appLabel: string;
  startMinutes: number;
  endMinutes: number;
  daysBitmask: number;
  reason: string;
  isEnabled: boolean;
  temporaryUnlockUntilMs: number | null;
  updatedAtMs: number;
}

export interface SaveRuleInput {
  packageName: string;
  appLabel: string;
  startMinutes: number;
  endMinutes: number;
  daysBitmask: number;
  reason: string;
  isEnabled?: boolean;
}

export interface InstalledApp {
  packageName: string;
  appLabel: string;
  isSuggestedSocial: boolean;
  iconUri: string | null;
}

export interface PermissionStatus {
  accessibilityEnabled: boolean;
  overlayEnabled: boolean;
  notificationsEnabled: boolean;
  exactAlarmsEnabled: boolean;
  batteryOptimizationIgnored: boolean;
  deviceAdminEnabled: boolean;
}

export interface NativeSettings {
  strictModeEnabled: boolean;
  emergencyUnlockDailyLimit: number;
  remainingEmergencyUnlocksToday: number;
}

export interface AppAttemptCount {
  packageName: string;
  appLabel: string;
  attemptCount: number;
}

export interface DailyAttemptCount {
  dateIso: string;
  dayLabel: string;
  count: number;
}

export interface RecentAttemptEvent {
  packageName: string;
  appLabel: string;
  timestampMs: number;
  wasEmergencyUnlocked: boolean;
}

export interface StatsSummary {
  todayAttempts: number;
  totalAttempts: number;
  estimatedMinutesSaved: number;
  streakDays: number;
  perApp: AppAttemptCount[];
  last7Days?: DailyAttemptCount[];
  recentAttempts?: RecentAttemptEvent[];
}

interface NativeBlockerSpec {
  getRules(): Promise<BlockRule[]>;
  saveRule(rule: SaveRuleInput): Promise<BlockRule>;
  setRuleEnabled(packageName: string, enabled: boolean): Promise<boolean>;
  deleteRule(packageName: string): Promise<boolean>;
  getInstalledApps(): Promise<InstalledApp[]>;
  getPermissionStatus(): Promise<PermissionStatus>;
  openAccessibilitySettings(): Promise<boolean>;
  openOverlaySettings(): Promise<boolean>;
  openExactAlarmSettings(): Promise<boolean>;
  openBatteryOptimizationSettings(): Promise<boolean>;
  openAppDetailsSettings(): Promise<boolean>;
  openDeviceAdminSettings(): Promise<boolean>;
  getSettings(): Promise<NativeSettings>;
  setStrictMode(enabled: boolean): Promise<boolean>;
  setEmergencyUnlockDailyLimit(limit: number): Promise<boolean>;
  triggerEmergencyUnlock(packageName: string): Promise<boolean>;
  getStats(): Promise<StatsSummary>;
  consumePendingEmergencyPackage(): Promise<string | null>;
  getDeviceManufacturer(): Promise<string>;
}

const nativeModule = NativeModules.NativeBlocker as NativeBlockerSpec | undefined;

function requireModule(): NativeBlockerSpec {
  if (!nativeModule) {
    throw new Error('NativeBlocker native module is unavailable on this platform.');
  }
  return nativeModule;
}

export const NativeBlocker = {
  getRules: (): Promise<BlockRule[]> => requireModule().getRules(),
  saveRule: (rule: SaveRuleInput): Promise<BlockRule> => requireModule().saveRule(rule),
  setRuleEnabled: (packageName: string, enabled: boolean): Promise<boolean> =>
    requireModule().setRuleEnabled(packageName, enabled),
  deleteRule: (packageName: string): Promise<boolean> =>
    requireModule().deleteRule(packageName),
  getInstalledApps: (): Promise<InstalledApp[]> => requireModule().getInstalledApps(),
  getPermissionStatus: (): Promise<PermissionStatus> =>
    requireModule().getPermissionStatus(),
  openAccessibilitySettings: (): Promise<boolean> =>
    requireModule().openAccessibilitySettings(),
  openOverlaySettings: (): Promise<boolean> => requireModule().openOverlaySettings(),
  openExactAlarmSettings: (): Promise<boolean> =>
    requireModule().openExactAlarmSettings(),
  openBatteryOptimizationSettings: (): Promise<boolean> =>
    requireModule().openBatteryOptimizationSettings(),
  openAppDetailsSettings: (): Promise<boolean> =>
    requireModule().openAppDetailsSettings(),
  openDeviceAdminSettings: (): Promise<boolean> =>
    requireModule().openDeviceAdminSettings(),
  requestNotificationsPermission: async (): Promise<boolean> => {
    if (Platform.OS !== 'android' || Platform.Version < 33) {
      return true;
    }
    const result = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
    );
    return result === PermissionsAndroid.RESULTS.GRANTED;
  },
  getSettings: (): Promise<NativeSettings> => requireModule().getSettings(),
  setStrictMode: (enabled: boolean): Promise<boolean> =>
    requireModule().setStrictMode(enabled),
  setEmergencyUnlockDailyLimit: (limit: number): Promise<boolean> =>
    requireModule().setEmergencyUnlockDailyLimit(limit),
  triggerEmergencyUnlock: (packageName: string): Promise<boolean> =>
    requireModule().triggerEmergencyUnlock(packageName),
  getStats: (): Promise<StatsSummary> => requireModule().getStats(),
  consumePendingEmergencyPackage: (): Promise<string | null> =>
    requireModule().consumePendingEmergencyPackage(),
  getDeviceManufacturer: (): Promise<string> =>
    requireModule().getDeviceManufacturer(),
};

