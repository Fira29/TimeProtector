import React, { useState } from 'react';
import {
  Image,
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeBlocker } from '../native/NativeBlocker';
import { useBlockerStore } from '../store/useBlockerStore';
import { useTheme } from '../theme/useTheme';

const shieldCheckIcon = require('../assets/shield-check.png');

interface Props {
  isOnboarding: boolean;
  onBack?: () => void;
  onDone: () => void;
  onOpenBatteryGuide: () => void;
}

interface PermissionItem {
  id: string;
  title: string;
  description: string;
  granted: boolean;
  actionLabel: string;
  onPress: () => void;
}

export function PermissionsScreen({
  isOnboarding,
  onBack,
  onDone,
  onOpenBatteryGuide,
}: Props) {
  const permissions = useBlockerStore(s => s.permissions);
  const { colors } = useTheme();
  const refreshAll = useBlockerStore(s => s.refreshAll);
  const completeOnboarding = useBlockerStore(s => s.completeOnboarding);
  const t = useBlockerStore(s => s.t)();
  const [disclosureVisible, setDisclosureVisible] = useState(false);

  const items: PermissionItem[] = [
    {
      id: 'accessibility',
      title: '1. Accessibility service',
      description:
        'Detects the active app package and returns you gently to the home screen when a blocked app opens.',
      granted: permissions.accessibilityEnabled,
      actionLabel: permissions.accessibilityEnabled ? 'Granted' : 'Open settings',
      onPress: () => setDisclosureVisible(true),
    },
    {
      id: 'overlay',
      title: '2. Display over other apps',
      description:
        'Shows your personal reason and release time card above the home screen.',
      granted: permissions.overlayEnabled,
      actionLabel: permissions.overlayEnabled ? 'Granted' : 'Open settings',
      onPress: () => {
        NativeBlocker.openOverlaySettings();
      },
    },
    {
      id: 'notifications',
      title: '3. Notifications',
      description:
        'Lets TimeProtector notify you as soon as a blocked app is available again.',
      granted:
        Platform.OS !== 'android' || Number(Platform.Version) < 33
          ? true
          : permissions.notificationsEnabled,
      actionLabel: permissions.notificationsEnabled ? 'Granted' : 'Allow',
      onPress: async () => {
        await NativeBlocker.requestNotificationsPermission();
        await refreshAll();
      },
    },
    {
      id: 'exactAlarms',
      title: '4. Exact alarms',
      description:
        'Releases blocks and sends notifications at the exact minute you set.',
      granted: permissions.exactAlarmsEnabled,
      actionLabel: permissions.exactAlarmsEnabled ? 'Granted' : 'Open settings',
      onPress: () => {
        NativeBlocker.openExactAlarmSettings();
      },
    },
    {
      id: 'battery',
      title: '5. Battery optimization',
      description:
        'Prevents aggressive phone battery savers from stopping TimeProtector in the background.',
      granted: permissions.batteryOptimizationIgnored,
      actionLabel: permissions.batteryOptimizationIgnored
        ? 'Granted'
        : 'Open settings',
      onPress: () => {
        NativeBlocker.openBatteryOptimizationSettings();
      },
    },
    {
      id: 'deviceAdmin',
      title: '6. Uninstall protection',
      description:
        'Optional Device Admin step that adds friction before TimeProtector can be uninstalled.',
      granted: permissions.deviceAdminEnabled,
      actionLabel: permissions.deviceAdminEnabled ? 'Granted' : 'Open settings',
      onPress: () => {
        NativeBlocker.openDeviceAdminSettings();
      },
    },
  ];

  const totalCount = items.length;
  const grantedCount = items.filter(item => item.granted).length;
  const remainingCount = totalCount - grantedCount;
  const progressPercent = (grantedCount / totalCount) * 100;
  const coreReady =
    permissions.accessibilityEnabled && permissions.overlayEnabled;

  const handleContinue = async () => {
    await completeOnboarding();
    onDone();
  };

  const handleBottomPress = () => {
    if (remainingCount === 0) {
      handleContinue();
      return;
    }
    const nextMissing = items.find(item => !item.granted);
    if (nextMissing) {
      nextMissing.onPress();
    }
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}>
      <StatusBar
        barStyle={colors.statusBarStyle}
        backgroundColor={colors.background}
      />

      <View style={styles.header}>
        {onBack ? (
          <TouchableOpacity
            style={styles.backBtn}
            onPress={onBack}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <View style={[styles.chevron, { borderColor: colors.text }]} />
          </TouchableOpacity>
        ) : (
          <View style={styles.backPlaceholder} />
        )}
        <View style={styles.headerTextWrap}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            Permissions setup
          </Text>
          <Text
            style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
            {grantedCount} of {totalCount} granted
          </Text>
        </View>
      </View>

      <View style={styles.progressTrackWrap}>
        <View
          style={[styles.progressTrack, { backgroundColor: colors.border }]}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${progressPercent}%`,
                backgroundColor: colors.primaryButton,
              },
            ]}
          />
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <Text style={[styles.introText, { color: colors.textSecondary }]}>
          Android needs these permissions so TimeProtector can gently guide you
          back to focus.
        </Text>

        <View
          style={[
            styles.noticeCard,
            {
              backgroundColor: colors.primarySoft,
              borderColor: colors.primarySoftBorder,
            },
          ]}>
          <View style={styles.noticeHeader}>
            <Image
              source={shieldCheckIcon}
              style={[styles.noticeIcon, { tintColor: colors.primary }]}
              resizeMode="contain"
            />
            <Text style={[styles.noticeTitle, { color: colors.text }]}>
              Accessibility consent notice
            </Text>
          </View>
          <Text style={[styles.noticeBody, { color: colors.textSecondary }]}>
            TimeProtector only checks the package name of the active app to
            enforce schedules you create. It never reads messages, passwords,
            keystrokes, or personal screen content, and nothing leaves your
            phone.
          </Text>
        </View>

        {items.map(item => (
          <PermissionCard key={item.id} item={item} />
        ))}

        <TouchableOpacity
          style={[
            styles.batteryGuideBtn,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
          activeOpacity={0.8}
          onPress={onOpenBatteryGuide}>
          <Text style={[styles.batteryGuideText, { color: colors.primary }]}>
            {t.batteryGuide}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      <View
        style={[
          styles.bottomBar,
          {
            backgroundColor: colors.background,
            borderTopColor: colors.border,
          },
        ]}>
        <TouchableOpacity
          style={[
            styles.bottomCta,
            {
              backgroundColor:
                remainingCount > 0 ? colors.primaryMuted : colors.primaryButton,
            },
          ]}
          activeOpacity={0.85}
          onPress={handleBottomPress}>
          <Text style={styles.bottomCtaText}>
            {remainingCount === 0
              ? 'Continue'
              : `Grant remaining (${remainingCount})`}
          </Text>
        </TouchableOpacity>

        {isOnboarding && remainingCount > 0 && (
          <TouchableOpacity
            style={styles.skipLink}
            activeOpacity={0.7}
            onPress={handleContinue}>
            <Text
              style={[styles.skipLinkText, { color: colors.textSecondary }]}>
              {coreReady ? 'Continue to TimeProtector' : 'Skip for now'}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      <Modal
        visible={disclosureVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setDisclosureVisible(false)}>
        <View style={[styles.modalBackdrop, { backgroundColor: colors.backdrop }]}>
          <View
            style={[styles.modalCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {t.disclosureTitle}
            </Text>
            <Text style={[styles.modalBody, { color: colors.textSecondary }]}>
              {t.disclosureBody}
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setDisclosureVisible(false)}>
                <Text
                  style={[
                    styles.modalCancelText,
                    { color: colors.textSecondary },
                  ]}>
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalConfirmBtn,
                  { backgroundColor: colors.primaryButton },
                ]}
                onPress={() => {
                  setDisclosureVisible(false);
                  NativeBlocker.openAccessibilitySettings();
                }}>
                <Text style={styles.modalConfirmText}>
                  {t.disclosureContinue}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function PermissionCard({ item }: { item: PermissionItem }) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: item.granted ? colors.primarySoftBorder : colors.border,
        },
      ]}>
      <View style={styles.cardTopRow}>
        <View
          style={[
            styles.statusCircle,
            {
              borderColor: item.granted
                ? colors.primaryButton
                : colors.textMuted,
              backgroundColor: item.granted
                ? colors.primaryButton
                : 'transparent',
            },
          ]}>
          {item.granted ? <View style={styles.checkmark} /> : null}
        </View>

        <View style={styles.cardTextCol}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            {item.title}
          </Text>
          <Text
            style={[
              styles.statusLabel,
              {
                color: item.granted ? colors.primary : colors.warningText,
              },
            ]}>
            {item.granted ? 'Granted' : 'Not granted'}
          </Text>
          <Text style={[styles.cardDesc, { color: colors.textSecondary }]}>
            {item.description}
          </Text>
        </View>
      </View>

      <View style={styles.cardFooter}>
        <TouchableOpacity
          style={[
            styles.actionPill,
            {
              backgroundColor: item.granted
                ? colors.primarySoft
                : colors.pillBg,
            },
          ]}
          activeOpacity={0.75}
          disabled={item.granted}
          onPress={item.onPress}>
          <Text
            style={[
              styles.actionPillText,
              { color: item.granted ? colors.primary : colors.text },
            ]}>
            {item.actionLabel}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F7F6F1',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 14,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  backPlaceholder: {
    width: 8,
  },
  chevron: {
    width: 11,
    height: 11,
    borderLeftWidth: 2.2,
    borderBottomWidth: 2.2,
    borderColor: '#121A18',
    transform: [{ rotate: '45deg' }, { translateX: 2 }],
  },
  headerTextWrap: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#121A18',
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#5C6864',
    marginTop: 1,
  },
  progressTrackWrap: {
    paddingHorizontal: 20,
    paddingBottom: 14,
  },
  progressTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E5E2D9',
    overflow: 'hidden',
  },
  progressFill: {
    height: 4,
    borderRadius: 2,
    backgroundColor: '#0D6E62',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 24,
    gap: 14,
  },
  introText: {
    fontSize: 15,
    lineHeight: 22,
    color: '#5C6864',
    marginBottom: 4,
  },
  noticeCard: {
    backgroundColor: '#E2EEEA',
    borderColor: '#BBD8D0',
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    marginBottom: 2,
  },
  noticeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  noticeIcon: {
    width: 18,
    height: 18,
  },
  noticeTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#121A18',
  },
  noticeBody: {
    fontSize: 13.5,
    lineHeight: 20,
    color: '#4B5B57',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E5E3DC',
    padding: 18,
    shadowColor: '#121A18',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  cardGranted: {
    borderColor: '#BBD8D0',
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  statusCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.8,
    borderColor: '#66716D',
    marginTop: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusCircleDone: {
    backgroundColor: '#0D6E62',
    borderColor: '#0D6E62',
  },
  checkmark: {
    width: 10,
    height: 6,
    borderLeftWidth: 2,
    borderBottomWidth: 2,
    borderColor: '#FFFFFF',
    transform: [{ rotate: '-45deg' }, { translateY: -1 }],
  },
  cardTextCol: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#121A18',
    marginBottom: 4,
  },
  statusLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
  },
  statusPending: {
    color: '#B45309',
  },
  statusGranted: {
    color: '#0D6E62',
  },
  cardDesc: {
    fontSize: 13.5,
    lineHeight: 19.5,
    color: '#5C6864',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 14,
  },
  actionPill: {
    backgroundColor: '#EFEEE8',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  actionPillGranted: {
    backgroundColor: '#E2EEEA',
  },
  actionPillText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#121A18',
  },
  actionPillTextGranted: {
    color: '#0D6E62',
  },
  batteryGuideBtn: {
    borderWidth: 1,
    borderColor: '#DCDAD2',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 2,
  },
  batteryGuideText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0D6E62',
  },
  bottomBar: {
    backgroundColor: '#F7F6F1',
    borderTopWidth: 1,
    borderTopColor: '#E5E2D9',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 14,
  },
  bottomCta: {
    backgroundColor: '#0D6E62',
    borderRadius: 26,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomCtaMuted: {
    backgroundColor: '#7FAEA8',
  },
  bottomCtaText: {
    color: '#FFFFFF',
    fontSize: 15.5,
    fontWeight: '700',
  },
  skipLink: {
    paddingTop: 10,
    alignItems: 'center',
  },
  skipLinkText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#5C6864',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 18, 16, 0.65)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
    gap: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#121A18',
  },
  modalBody: {
    fontSize: 14,
    color: '#5C6864',
    lineHeight: 20,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  modalCancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  modalCancelText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#5C6864',
  },
  modalConfirmBtn: {
    backgroundColor: '#0D6E62',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  modalConfirmText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
