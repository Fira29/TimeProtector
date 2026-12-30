import React from 'react';
import {
  Alert,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LanguageCode } from '../i18n/translations';
import { useBlockerStore } from '../store/useBlockerStore';
import { useTheme } from '../theme/useTheme';
import { isRuleBlockedAt } from '../utils/timeRules';

interface Props {
  onOpenPermissions: () => void;
  onOpenBatteryGuide: () => void;
}

const LANGUAGES: { code: LanguageCode; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'am', label: 'አማርኛ' },
  { code: 'om', label: 'Afaan Oromoo' },
];

export function SettingsScreen({
  onOpenPermissions,
  onOpenBatteryGuide,
}: Props) {
  const { colors, isDark } = useTheme();
  const settings = useBlockerStore(s => s.settings);
  const rules = useBlockerStore(s => s.rules);
  const language = useBlockerStore(s => s.language);
  const setStrictMode = useBlockerStore(s => s.setStrictMode);
  const setEmergencyLimit = useBlockerStore(s => s.setEmergencyLimit);
  const setLanguage = useBlockerStore(s => s.setLanguage);
  const setDarkMode = useBlockerStore(s => s.setDarkMode);
  const t = useBlockerStore(s => s.t)();

  const now = new Date();
  const hasActiveBlockedRule = rules.some(r => isRuleBlockedAt(r, now));
  const strictLocked = settings.strictModeEnabled && hasActiveBlockedRule;

  const handleStrictToggle = async (val: boolean) => {
    try {
      await setStrictMode(val);
    } catch (err: any) {
      Alert.alert('Strict Mode', err?.message ?? 'Cannot change while blocked');
    }
  };

  const handleLimitChange = async (limit: number) => {
    try {
      await setEmergencyLimit(limit);
    } catch (err: any) {
      Alert.alert('Strict Mode', err?.message ?? 'Cannot change while blocked');
    }
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top']}>
      <StatusBar
        barStyle={colors.statusBarStyle}
        backgroundColor={colors.background}
      />

      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          {t.settingsTitle}
        </Text>
      </View>

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          <View style={styles.rowBetween}>
            <View style={styles.flexOne}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                Dark mode
              </Text>
              <Text style={[styles.cardDesc, { color: colors.textSecondary }]}>
                Use calm dark colors across every screen.
              </Text>
            </View>
            <Switch
              value={isDark}
              onValueChange={setDarkMode}
              trackColor={{ false: colors.toggleOff, true: colors.primaryMuted }}
              thumbColor={isDark ? colors.primary : '#FFFFFF'}
            />
          </View>
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          <View style={styles.rowBetween}>
            <View style={styles.flexOne}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                {t.strictMode}
              </Text>
              <Text style={[styles.cardDesc, { color: colors.textSecondary }]}>
                {t.strictModeDesc}
              </Text>
            </View>
            <Switch
              value={settings.strictModeEnabled}
              disabled={strictLocked}
              onValueChange={handleStrictToggle}
              trackColor={{ false: colors.toggleOff, true: colors.primaryMuted }}
              thumbColor={
                settings.strictModeEnabled ? colors.primary : '#FFFFFF'
              }
            />
          </View>
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            Daily Emergency Unlock Limit
          </Text>
          <View style={styles.chipRow}>
            {[0, 1, 2, 3].map(count => {
              const active = settings.emergencyUnlockDailyLimit === count;
              return (
                <TouchableOpacity
                  key={count}
                  disabled={strictLocked}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active
                        ? colors.primaryButton
                        : colors.inputBg,
                      borderColor: active
                        ? colors.primaryButton
                        : colors.inputBorder,
                    },
                  ]}
                  onPress={() => handleLimitChange(count)}>
                  <Text
                    style={[
                      styles.chipText,
                      { color: active ? '#FFFFFF' : colors.text },
                    ]}>
                    {count === 0 ? 'Off' : `${count} / day`}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            {t.language}
          </Text>
          <View style={styles.chipRow}>
            {LANGUAGES.map(item => {
              const active = language === item.code;
              return (
                <TouchableOpacity
                  key={item.code}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active
                        ? colors.primaryButton
                        : colors.inputBg,
                      borderColor: active
                        ? colors.primaryButton
                        : colors.inputBorder,
                    },
                  ]}
                  onPress={() => setLanguage(item.code)}>
                  <Text
                    style={[
                      styles.chipText,
                      { color: active ? '#FFFFFF' : colors.text },
                    ]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <TouchableOpacity
          style={[
            styles.navCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
          onPress={onOpenPermissions}>
          <Text style={[styles.navTitle, { color: colors.text }]}>
            {t.permissionsHealth}
          </Text>
          <Text style={[styles.arrow, { color: colors.textSecondary }]}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.navCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
          onPress={onOpenBatteryGuide}>
          <Text style={[styles.navTitle, { color: colors.text }]}>
            {t.batteryGuide}
          </Text>
          <Text style={[styles.arrow, { color: colors.textSecondary }]}>›</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 12,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  container: { flex: 1 },
  content: { paddingHorizontal: 18, paddingBottom: 32, gap: 12 },
  card: {
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    gap: 10,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  flexOne: { flex: 1 },
  cardTitle: { fontSize: 15.5, fontWeight: '700' },
  cardDesc: { fontSize: 13, marginTop: 3 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipText: { fontSize: 13, fontWeight: '600' },
  navCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
  },
  navTitle: { fontSize: 15.5, fontWeight: '600' },
  arrow: { fontSize: 22 },
});
