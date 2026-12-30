import React, { useMemo, useState } from 'react';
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
import { BlockRule } from '../native/NativeBlocker';
import { useBlockerStore } from '../store/useBlockerStore';
import { useTheme } from '../theme/useTheme';
import {
  formatDurationCompact,
  formatMinutes,
  getMinutesUntilNextStart,
  getMinutesUntilRelease,
  isRuleBlockedAt,
} from '../utils/timeRules';

const warningIcon = require('../assets/icon-warning.png');
const lockIcon = require('../assets/icon-lock.png');
const playIcon = require('../assets/icon-play.png');

const BADGE_PALETTE = [
  '#2F5878',
  '#7D4E6D',
  '#8F4843',
  '#2E6B5B',
  '#5A5478',
  '#7D6038',
];

function badgeColorFor(pkg: string): string {
  let hash = 0;
  for (let i = 0; i < pkg.length; i += 1) {
    hash = (hash * 31 + pkg.charCodeAt(i)) % 100000;
  }
  return BADGE_PALETTE[Math.abs(hash) % BADGE_PALETTE.length];
}

interface Props {
  onAddRule: () => void;
  onEditRule: (rule: BlockRule) => void;
  onFixPermissions: () => void;
  onEmergencyUnlock: (rule: BlockRule) => void;
}

export function DashboardScreen({
  onAddRule,
  onEditRule,
  onFixPermissions,
  onEmergencyUnlock,
}: Props) {
  const rules = useBlockerStore(s => s.rules);
  const { colors } = useTheme();
  const installedApps = useBlockerStore(s => s.installedApps);
  const permissions = useBlockerStore(s => s.permissions);
  const settings = useBlockerStore(s => s.settings);
  const [previewRule, setPreviewRule] = useState<BlockRule | null>(null);

  const now = new Date();

  const iconByPkg = useMemo(() => {
    const map = new Map<string, string>();
    installedApps.forEach(a => {
      if (a.iconUri) {
        map.set(a.packageName, a.iconUri);
      }
    });
    return map;
  }, [installedApps]);

  const missingPermissionsCount = useMemo(() => {
    const notifGranted =
      Platform.OS !== 'android' || Number(Platform.Version) < 33
        ? true
        : permissions.notificationsEnabled;
    const checks = [
      permissions.accessibilityEnabled,
      permissions.overlayEnabled,
      notifGranted,
      permissions.exactAlarmsEnabled,
      permissions.batteryOptimizationIgnored,
      permissions.deviceAdminEnabled,
    ];
    return checks.filter(ok => !ok).length;
  }, [permissions]);

  const { activeRules, upcomingRules } = useMemo(() => {
    const active: { rule: BlockRule; minutesLeft: number }[] = [];
    const upcoming: { rule: BlockRule; minutesUntil: number }[] = [];

    for (const rule of rules) {
      if (!rule.isEnabled) {
        continue;
      }
      if (isRuleBlockedAt(rule, now)) {
        active.push({
          rule,
          minutesLeft: getMinutesUntilRelease(rule, now) ?? 0,
        });
      } else {
        const until = getMinutesUntilNextStart(rule, now);
        if (until !== null) {
          upcoming.push({ rule, minutesUntil: until });
        }
      }
    }

    active.sort((a, b) => a.minutesLeft - b.minutesLeft);
    upcoming.sort((a, b) => a.minutesUntil - b.minutesUntil);
    return { activeRules: active, upcomingRules: upcoming };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rules]);

  const lockedCount = activeRules.length;
  const nextReleaseEntry = activeRules[0] ?? null;
  const nextUpcomingEntry = upcomingRules[0] ?? null;

  const heroSubtext = nextReleaseEntry
    ? `Next release at ${formatMinutes(
        nextReleaseEntry.rule.endMinutes,
      )} · in ${formatDurationCompact(nextReleaseEntry.minutesLeft)}`
    : nextUpcomingEntry
    ? `Next block starts at ${formatMinutes(
        nextUpcomingEntry.rule.startMinutes,
      )} · in ${formatDurationCompact(nextUpcomingEntry.minutesUntil)}`
    : 'Tap + Add block to lock your first distracting app.';

  const previewTarget =
    nextReleaseEntry?.rule ?? rules.find(r => r.isEnabled) ?? rules[0] ?? null;

  const renderAppBadge = (rule: BlockRule) => {
    const uri = iconByPkg.get(rule.packageName);
    if (uri) {
      return <Image source={{ uri }} style={styles.appIconImg} />;
    }
    const letter = (rule.appLabel.trim()[0] ?? '?').toUpperCase();
    return (
      <View
        style={[
          styles.appBadge,
          { backgroundColor: badgeColorFor(rule.packageName) },
        ]}>
        <Text style={styles.appBadgeLetter}>{letter}</Text>
      </View>
    );
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top']}>
      <StatusBar
        barStyle={colors.statusBarStyle}
        backgroundColor={colors.background}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        {missingPermissionsCount > 0 && (
          <View
            style={[
              styles.warningCard,
              {
                backgroundColor: colors.warningBg,
                borderColor: colors.warningBorder,
              },
            ]}>
            <Image
              source={warningIcon}
              style={[styles.warningIcon, { tintColor: colors.warningText }]}
              resizeMode="contain"
            />
            <View style={styles.warningTextCol}>
              <Text style={[styles.warningTitle, { color: colors.text }]}>
                {missingPermissionsCount} permission
                {missingPermissionsCount === 1 ? '' : 's'} missing
              </Text>
              <Text
                style={[styles.warningDesc, { color: colors.textSecondary }]}>
                Protection may pause until all Android permissions are enabled.
              </Text>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={onFixPermissions}
                style={styles.warningLinkWrap}>
                <Text
                  style={[styles.warningLink, { color: colors.warningText }]}>
                  Fix permissions
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        <View
          style={[
            styles.heroCard,
            {
              backgroundColor: colors.primarySoft,
              borderColor: colors.primarySoftBorder,
            },
          ]}>
          <View style={styles.heroLabelRow}>
            <Image
              source={lockIcon}
              style={[styles.lockIcon, { tintColor: colors.primary }]}
              resizeMode="contain"
            />
            <Text style={[styles.heroLabel, { color: colors.primary }]}>
              {lockedCount > 0 ? 'Focus mode active' : 'Ready to focus'}
            </Text>
          </View>

          <Text style={[styles.heroHeadline, { color: colors.text }]}>
            {lockedCount > 0
              ? `${lockedCount} app${lockedCount === 1 ? '' : 's'} locked now`
              : 'All apps open'}
          </Text>
          <Text style={[styles.heroSubtext, { color: colors.textSecondary }]}>
            {heroSubtext}
          </Text>

          <TouchableOpacity
            style={[
              styles.heroCta,
              { backgroundColor: colors.primaryButton },
            ]}
            activeOpacity={0.85}
            onPress={() => {
              if (previewTarget) {
                setPreviewRule(previewTarget);
              } else {
                onAddRule();
              }
            }}>
            {previewTarget ? (
              <Image
                source={playIcon}
                style={styles.playIcon}
                resizeMode="contain"
              />
            ) : null}
            <Text style={styles.heroCtaText}>
              {previewTarget
                ? 'Preview block message'
                : 'Add your first block'}
            </Text>
          </TouchableOpacity>
        </View>

        {activeRules.length > 0 && (
          <View style={styles.section}>
            <Text
              style={[styles.sectionTitle, { color: colors.textSecondary }]}>
              Active right now
            </Text>
            {activeRules.map(({ rule, minutesLeft }) => (
              <TouchableOpacity
                key={rule.packageName}
                style={[
                  styles.ruleCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
                activeOpacity={0.75}
                onPress={() => setPreviewRule(rule)}>
                {renderAppBadge(rule)}
                <View style={styles.ruleInfo}>
                  <Text
                    style={[styles.ruleName, { color: colors.text }]}
                    numberOfLines={1}>
                    {rule.appLabel}
                  </Text>
                  <Text
                    style={[styles.ruleTime, { color: colors.textSecondary }]}>
                    {formatMinutes(rule.startMinutes)} –{' '}
                    {formatMinutes(rule.endMinutes)}
                  </Text>
                </View>
                <View style={styles.ruleRight}>
                  <Text style={[styles.leftText, { color: colors.primary }]}>
                    {formatDurationCompact(minutesLeft)} left
                  </Text>
                  <Text style={[styles.tapHint, { color: colors.textMuted }]}>
                    Tap to preview
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {upcomingRules.length > 0 && (
          <View style={styles.section}>
            <Text
              style={[styles.sectionTitle, { color: colors.textSecondary }]}>
              Upcoming today
            </Text>
            {upcomingRules.map(({ rule, minutesUntil }) => (
              <TouchableOpacity
                key={rule.packageName}
                style={[
                  styles.ruleCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
                activeOpacity={0.75}
                onPress={() => onEditRule(rule)}>
                {renderAppBadge(rule)}
                <View style={styles.ruleInfo}>
                  <Text
                    style={[styles.ruleName, { color: colors.text }]}
                    numberOfLines={1}>
                    {rule.appLabel}
                  </Text>
                  <Text
                    style={[styles.ruleTime, { color: colors.textSecondary }]}>
                    {formatMinutes(rule.startMinutes)} –{' '}
                    {formatMinutes(rule.endMinutes)}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.upcomingRight,
                    { color: colors.textSecondary },
                  ]}>
                  in {formatDurationCompact(minutesUntil)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {rules.length === 0 && (
          <View
            style={[
              styles.emptyCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              No blocks scheduled yet
            </Text>
            <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
              Choose an app that distracts you, pick a schedule, and write your
              reason to stay focused.
            </Text>
          </View>
        )}
      </ScrollView>

      <TouchableOpacity
        style={[styles.fab, { backgroundColor: colors.primaryButton }]}
        activeOpacity={0.85}
        onPress={onAddRule}>
        <Text style={styles.fabPlus}>+</Text>
        <Text style={styles.fabText}>Add block</Text>
      </TouchableOpacity>

      <Modal
        visible={previewRule !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewRule(null)}>
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setPreviewRule(null)}>
          <View style={styles.overlayCard}>
            <Text style={styles.overlayBadge}>TimeProtector</Text>
            <Text style={styles.overlayHeadline}>
              {previewRule?.appLabel} is blocked until{' '}
              {previewRule ? formatMinutes(previewRule.endMinutes) : ''}
            </Text>
            <Text style={styles.overlayReason}>
              You said: "
              {previewRule?.reason.trim() ||
                'Stay focused on what matters to you.'}
              "
            </Text>
            <TouchableOpacity
              style={styles.overlayPrimaryBtn}
              onPress={() => setPreviewRule(null)}>
              <Text style={styles.overlayPrimaryText}>Back to Home</Text>
            </TouchableOpacity>
            {previewRule &&
              !settings.strictModeEnabled &&
              settings.remainingEmergencyUnlocksToday > 0 && (
                <TouchableOpacity
                  style={styles.overlaySecondaryBtn}
                  onPress={() => {
                    const target = previewRule;
                    setPreviewRule(null);
                    onEmergencyUnlock(target);
                  }}>
                  <Text style={styles.overlaySecondaryText}>
                    Emergency unlock
                  </Text>
                </TouchableOpacity>
              )}
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F7F6F1',
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 100,
    gap: 16,
  },
  warningCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F3E8D8',
    borderColor: '#E3CEB0',
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  warningIcon: {
    width: 22,
    height: 22,
    marginTop: 1,
  },
  warningTextCol: {
    flex: 1,
  },
  warningTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#121A18',
    marginBottom: 4,
  },
  warningDesc: {
    fontSize: 13.5,
    lineHeight: 19,
    color: '#4B5552',
  },
  warningLinkWrap: {
    marginTop: 10,
    alignSelf: 'flex-start',
  },
  warningLink: {
    fontSize: 14,
    fontWeight: '700',
    color: '#A8530A',
  },
  heroCard: {
    backgroundColor: '#E2EEEA',
    borderColor: '#BDD8D0',
    borderWidth: 1,
    borderRadius: 20,
    padding: 20,
  },
  heroLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  lockIcon: {
    width: 17,
    height: 17,
  },
  heroLabel: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#0D6E62',
  },
  heroHeadline: {
    fontSize: 28,
    fontWeight: '800',
    color: '#121A18',
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  heroSubtext: {
    fontSize: 14.5,
    color: '#546460',
    marginBottom: 18,
  },
  heroCta: {
    backgroundColor: '#0D6E62',
    borderRadius: 26,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  playIcon: {
    width: 13,
    height: 13,
  },
  heroCtaText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  section: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#5C6864',
    paddingHorizontal: 2,
  },
  ruleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E3DC',
    padding: 14,
    gap: 14,
    shadowColor: '#121A18',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  appBadge: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appBadgeLetter: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  appIconImg: {
    width: 44,
    height: 44,
    borderRadius: 12,
  },
  ruleInfo: {
    flex: 1,
  },
  ruleName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#121A18',
  },
  ruleTime: {
    fontSize: 13.5,
    color: '#5C6864',
    marginTop: 2,
  },
  ruleRight: {
    alignItems: 'flex-end',
  },
  leftText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0D6E62',
  },
  tapHint: {
    fontSize: 12,
    color: '#6C7672',
    marginTop: 2,
  },
  upcomingRight: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#4B5552',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E3DC',
    padding: 20,
    gap: 6,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#121A18',
  },
  emptyDesc: {
    fontSize: 14,
    lineHeight: 20,
    color: '#5C6864',
  },
  fab: {
    position: 'absolute',
    right: 18,
    bottom: 16,
    backgroundColor: '#0D6E62',
    borderRadius: 28,
    paddingHorizontal: 20,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    shadowColor: '#0D6E62',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
  },
  fabPlus: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '500',
    lineHeight: 20,
  },
  fabText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 18, 16, 0.72)',
    justifyContent: 'center',
    padding: 24,
  },
  overlayCard: {
    backgroundColor: '#142622',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#2E6B5B',
    padding: 24,
  },
  overlayBadge: {
    color: '#6EF2C7',
    fontSize: 13,
    fontWeight: '700',
  },
  overlayHeadline: {
    color: '#FFFFFF',
    fontSize: 21,
    fontWeight: '700',
    marginTop: 10,
    marginBottom: 12,
  },
  overlayReason: {
    color: '#D5E7E1',
    fontSize: 16,
    lineHeight: 22,
    marginBottom: 20,
  },
  overlayPrimaryBtn: {
    backgroundColor: '#6EF2C7',
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
  },
  overlayPrimaryText: {
    color: '#0A1F1A',
    fontSize: 15,
    fontWeight: '700',
  },
  overlaySecondaryBtn: {
    paddingTop: 14,
    alignItems: 'center',
  },
  overlaySecondaryText: {
    color: '#9CC2B6',
    fontSize: 14,
    fontWeight: '600',
  },
});
