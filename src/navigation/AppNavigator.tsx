import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React, { useEffect, useMemo, useState } from 'react';
import { AppState, Image, StyleSheet } from 'react-native';
import { EmergencyUnlockModal } from '../components/EmergencyUnlockModal';
import { BlockRule } from '../native/NativeBlocker';
import { AppPickerScreen, SelectedAppItem } from '../screens/AppPickerScreen';
import { BatteryGuideScreen } from '../screens/BatteryGuideScreen';
import { DashboardScreen } from '../screens/DashboardScreen';
import { PermissionsScreen } from '../screens/PermissionsScreen';
import { RulesListScreen } from '../screens/RulesListScreen';
import { RuleSetupScreen } from '../screens/RuleSetupScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { StatsScreen } from '../screens/StatsScreen';
import { WelcomeScreen } from '../screens/WelcomeScreen';
import { useBlockerStore } from '../store/useBlockerStore';
import { useTheme } from '../theme/useTheme';

const tabHomeIcon = require('../assets/tab-home.png');
const tabRulesIcon = require('../assets/tab-rules.png');
const tabStatsIcon = require('../assets/tab-stats.png');
const tabSettingsIcon = require('../assets/tab-settings.png');

export type RootStackParamList = {
  Welcome: undefined;
  MainTabs: undefined;
  AppPicker: undefined;
  RuleSetup: {
    packageName: string;
    appLabel: string;
    selectedApps?: SelectedAppItem[];
  };
  Permissions: { isOnboarding: boolean };
  BatteryGuide: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator();

function TabIcon({ source, color }: { source: any; color: string }) {
  return (
    <Image
      source={source}
      style={[styles.tabIcon, { tintColor: color }]}
      resizeMode="contain"
    />
  );
}

const renderHomeIcon = ({ color }: { color: string }) => (
  <TabIcon source={tabHomeIcon} color={color} />
);
const renderRulesIcon = ({ color }: { color: string }) => (
  <TabIcon source={tabRulesIcon} color={color} />
);
const renderStatsIcon = ({ color }: { color: string }) => (
  <TabIcon source={tabStatsIcon} color={color} />
);
const renderSettingsIcon = ({ color }: { color: string }) => (
  <TabIcon source={tabSettingsIcon} color={color} />
);

function MainTabs({ navigation }: any) {
  const { colors } = useTheme();
  const t = useBlockerStore(s => s.t)();
  const [emergencyTarget, setEmergencyTarget] = useState<BlockRule | null>(
    null,
  );
  const settings = useBlockerStore(s => s.settings);
  const rules = useBlockerStore(s => s.rules);
  const pendingEmergencyPackage = useBlockerStore(
    s => s.pendingEmergencyPackage,
  );
  const clearPendingEmergencyPackage = useBlockerStore(
    s => s.clearPendingEmergencyPackage,
  );
  const triggerEmergencyUnlock = useBlockerStore(
    s => s.triggerEmergencyUnlock,
  );

  useEffect(() => {
    if (!pendingEmergencyPackage) {
      return;
    }
    const match = rules.find(r => r.packageName === pendingEmergencyPackage);
    if (match) {
      setEmergencyTarget(match);
      clearPendingEmergencyPackage();
    }
  }, [pendingEmergencyPackage, rules, clearPendingEmergencyPackage]);

  return (
    <>
      <Tab.Navigator
        screenOptions={{
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.tabInactive,
          tabBarStyle: [
            styles.tabBar,
            {
              backgroundColor: colors.tabBarBg,
              borderTopColor: colors.border,
            },
          ],
          tabBarLabelStyle: styles.tabLabel,
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          headerShadowVisible: false,
        }}>
        <Tab.Screen
          name="Dashboard"
          options={{
            headerShown: false,
            tabBarLabel: t.navHome,
            tabBarIcon: renderHomeIcon,
          }}>
          {() => (
            <DashboardScreen
              onAddRule={() => navigation.navigate('AppPicker')}
              onEditRule={rule =>
                navigation.navigate('RuleSetup', {
                  packageName: rule.packageName,
                  appLabel: rule.appLabel,
                })
              }
              onFixPermissions={() =>
                navigation.navigate('Permissions', { isOnboarding: false })
              }
              onEmergencyUnlock={rule => setEmergencyTarget(rule)}
            />
          )}
        </Tab.Screen>
        <Tab.Screen
          name="Rules"
          options={{
            headerShown: false,
            tabBarLabel: 'Rules',
            tabBarIcon: renderRulesIcon,
          }}>
          {() => (
            <RulesListScreen
              onAddRule={() => navigation.navigate('AppPicker')}
              onEditRule={rule =>
                navigation.navigate('RuleSetup', {
                  packageName: rule.packageName,
                  appLabel: rule.appLabel,
                })
              }
            />
          )}
        </Tab.Screen>
        <Tab.Screen
          name="Stats"
          component={StatsScreen}
          options={{
            headerShown: false,
            tabBarLabel: t.navStats,
            tabBarIcon: renderStatsIcon,
          }}
        />
        <Tab.Screen
          name="Settings"
          options={{
            headerShown: false,
            tabBarLabel: t.navSettings,
            tabBarIcon: renderSettingsIcon,
          }}>
          {() => (
            <SettingsScreen
              onOpenPermissions={() =>
                navigation.navigate('Permissions', { isOnboarding: false })
              }
              onOpenBatteryGuide={() => navigation.navigate('BatteryGuide')}
            />
          )}
        </Tab.Screen>
      </Tab.Navigator>

      <EmergencyUnlockModal
        visible={emergencyTarget !== null}
        appLabel={emergencyTarget?.appLabel ?? ''}
        remainingToday={settings.remainingEmergencyUnlocksToday}
        onDismiss={() => setEmergencyTarget(null)}
        onConfirm={async () => {
          if (emergencyTarget) {
            await triggerEmergencyUnlock(emergencyTarget.packageName);
          }
          setEmergencyTarget(null);
        }}
      />
    </>
  );
}

export function AppNavigator() {
  const { colors, isDark } = useTheme();
  const hydrate = useBlockerStore(s => s.hydrate);
  const refreshAll = useBlockerStore(s => s.refreshAll);
  const hydrated = useBlockerStore(s => s.hydrated);
  const onboardingCompleted = useBlockerStore(s => s.onboardingCompleted);
  const permissions = useBlockerStore(s => s.permissions);
  const t = useBlockerStore(s => s.t)();

  useEffect(() => {
    hydrate();
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') {
        refreshAll();
      }
    });
    return () => sub.remove();
  }, [hydrate, refreshAll]);

  const navTheme = useMemo(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: colors.primary,
        background: colors.background,
        card: colors.tabBarBg,
        text: colors.text,
        border: colors.border,
      },
    };
  }, [isDark, colors]);

  if (!hydrated) {
    return null;
  }

  const coreReady =
    permissions.accessibilityEnabled && permissions.overlayEnabled;
  const needsOnboarding = !onboardingCompleted;

  return (
    <NavigationContainer theme={navTheme}>
      <Stack.Navigator
        initialRouteName={needsOnboarding ? 'Welcome' : 'MainTabs'}
        screenOptions={{
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          headerShadowVisible: false,
        }}>
        <Stack.Screen name="Welcome" options={{ headerShown: false }}>
          {({ navigation }) => (
            <WelcomeScreen
              onGetStarted={() => {
                if (coreReady) {
                  useBlockerStore.getState().completeOnboarding();
                  navigation.reset({ index: 0, routes: [{ name: 'MainTabs' }] });
                } else {
                  navigation.navigate('Permissions', { isOnboarding: true });
                }
              }}
            />
          )}
        </Stack.Screen>
        <Stack.Screen
          name="MainTabs"
          component={MainTabs}
          options={{ headerShown: false }}
        />
        <Stack.Screen name="AppPicker" options={{ headerShown: false }}>
          {({ navigation }) => (
            <AppPickerScreen
              onBack={() => navigation.goBack()}
              onContinue={selected =>
                navigation.navigate('RuleSetup', {
                  packageName: selected[0].packageName,
                  appLabel: selected[0].appLabel,
                  selectedApps: selected,
                })
              }
            />
          )}
        </Stack.Screen>
        <Stack.Screen name="RuleSetup" options={{ headerShown: false }}>
          {({ route, navigation }) => (
            <RuleSetupScreen
              packageName={route.params.packageName}
              appLabel={route.params.appLabel}
              selectedApps={route.params.selectedApps}
              onBack={() => navigation.goBack()}
              onSaved={() => navigation.popToTop()}
            />
          )}
        </Stack.Screen>
        <Stack.Screen
          name="Permissions"
          initialParams={{ isOnboarding: needsOnboarding }}
          options={{ headerShown: false }}>
          {({ route, navigation }) => (
            <PermissionsScreen
              isOnboarding={route.params?.isOnboarding ?? false}
              onBack={
                navigation.canGoBack() ? () => navigation.goBack() : undefined
              }
              onDone={() =>
                navigation.reset({ index: 0, routes: [{ name: 'MainTabs' }] })
              }
              onOpenBatteryGuide={() => navigation.navigate('BatteryGuide')}
            />
          )}
        </Stack.Screen>
        <Stack.Screen
          name="BatteryGuide"
          component={BatteryGuideScreen}
          options={{ title: t.batteryGuide }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    borderTopWidth: 1,
    height: 62,
    paddingTop: 6,
    paddingBottom: 8,
  },
  tabLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  tabIcon: {
    width: 22,
    height: 22,
  },
});
