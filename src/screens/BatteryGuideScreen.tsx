import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { NativeBlocker } from '../native/NativeBlocker';
import { useBlockerStore } from '../store/useBlockerStore';
import { useTheme } from '../theme/useTheme';

const GUIDES = [
  {
    title: 'Tecno / Infinix (HiOS / XOS)',
    steps: [
      '1. Open Phone Master → App Management → Auto-start Management, and enable TimeProtector.',
      "2. Settings → Battery → Battery Optimization → All apps → TimeProtector → Don't optimize.",
      '3. Open Recent Apps, pull down on TimeProtector, and tap Lock so it is not cleared.',
    ],
  },
  {
    title: 'Xiaomi / Redmi / POCO (MIUI / HyperOS)',
    steps: [
      '1. App Info → Autostart → Turn ON for TimeProtector.',
      '2. App Info → Battery saver → Choose "No restrictions".',
      '3. In Recent Apps, long-press TimeProtector and tap the Lock icon.',
    ],
  },
  {
    title: 'Samsung (One UI)',
    steps: [
      '1. Settings → Battery → Background usage limits → Never auto sleeping apps → Add TimeProtector.',
      '2. App Info → Battery → Choose "Unrestricted".',
    ],
  },
];

export function BatteryGuideScreen() {
  const { colors } = useTheme();
  const manufacturer = useBlockerStore(s => s.manufacturer);
  const lower = manufacturer.toLowerCase();

  const detected =
    lower.includes('tecno') || lower.includes('infinix') || lower.includes('itel')
      ? 'Tecno / Infinix (HiOS / XOS)'
      : lower.includes('xiaomi') || lower.includes('redmi') || lower.includes('poco')
      ? 'Xiaomi / Redmi / POCO'
      : lower.includes('samsung')
      ? 'Samsung (One UI)'
      : `Standard Android (${manufacturer})`;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}>
      <View
        style={[
          styles.highlightCard,
          {
            backgroundColor: colors.primarySoft,
            borderColor: colors.primarySoftBorder,
          },
        ]}>
        <Text style={[styles.highlightTitle, { color: colors.primary }]}>
          Detected device: {detected}
        </Text>
        <Text style={[styles.highlightBody, { color: colors.text }]}>
          If Android shows "Restricted setting" when turning on Accessibility,
          open App Info → 3-dot menu → Allow restricted settings.
        </Text>
      </View>

      <TouchableOpacity
        style={[styles.btn, { backgroundColor: colors.primaryButton }]}
        onPress={() => NativeBlocker.openAppDetailsSettings()}>
        <Text style={styles.btnText}>Open TimeProtector App Info</Text>
      </TouchableOpacity>

      {GUIDES.map(guide => (
        <View
          key={guide.title}
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            {guide.title}
          </Text>
          {guide.steps.map(step => (
            <Text
              key={step}
              style={[styles.step, { color: colors.textSecondary }]}>
              {step}
            </Text>
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  highlightCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 6,
  },
  highlightTitle: { fontSize: 15, fontWeight: '700' },
  highlightBody: { fontSize: 13, lineHeight: 19 },
  btn: {
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
  },
  btnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  card: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    gap: 6,
  },
  cardTitle: { fontSize: 15, fontWeight: '700' },
  step: { fontSize: 13, lineHeight: 19 },
});
