import React, { useMemo } from 'react';
import {
  Alert,
  FlatList,
  Image,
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
  formatDaysSummary,
  formatMinutes,
  isRuleBlockedAt,
} from '../utils/timeRules';

const lockTealIcon = require('../assets/icon-lock.png');
const lockDarkIcon = require('../assets/icon-lock-dark.png');
const editIcon = require('../assets/icon-edit.png');
const trashIcon = require('../assets/icon-trash.png');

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
}

export function RulesListScreen({ onAddRule, onEditRule }: Props) {
  const rules = useBlockerStore(s => s.rules);
  const { colors } = useTheme();
  const installedApps = useBlockerStore(s => s.installedApps);
  const settings = useBlockerStore(s => s.settings);
  const toggleRule = useBlockerStore(s => s.toggleRule);
  const deleteRule = useBlockerStore(s => s.deleteRule);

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

  const confirmDelete = (rule: BlockRule, strictLocked: boolean) => {
    if (strictLocked) {
      Alert.alert(
        'Strict mode active',
        'You cannot delete this rule while it is actively blocking.',
      );
      return;
    }
    Alert.alert(
      `Delete ${rule.appLabel} rule?`,
      'This removes the scheduled block for this app.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteRule(rule.packageName);
            } catch (err: any) {
              Alert.alert('Cannot delete', err?.message ?? 'Unknown error');
            }
          },
        },
      ],
    );
  };

  const handleToggle = async (rule: BlockRule, nextEnabled: boolean) => {
    try {
      await toggleRule(rule.packageName, nextEnabled);
    } catch (err: any) {
      Alert.alert('Strict mode active', err?.message ?? 'Cannot change now');
    }
  };

  const scheduleCountLabel =
    rules.length === 1 ? '1 schedule' : `${rules.length} schedules`;

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top']}>
      <StatusBar
        barStyle={colors.statusBarStyle}
        backgroundColor={colors.background}
      />

      <View style={styles.header}>
        <View>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            Rules
          </Text>
          <Text style={[styles.headerSub, { color: colors.textSecondary }]}>
            {scheduleCountLabel}
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.addBtn, { backgroundColor: colors.primaryButton }]}
          activeOpacity={0.85}
          onPress={onAddRule}>
          <Text style={styles.addPlus}>+</Text>
          <Text style={styles.addText}>Add</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={rules}
        keyExtractor={item => item.packageName}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              No rules scheduled
            </Text>
            <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
              Tap + Add to schedule your first app block.
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const blockedNow = isRuleBlockedAt(item, now);
          const strictMode = settings.strictModeEnabled;
          const strictLocked = blockedNow && strictMode;
          const uri = iconByPkg.get(item.packageName);

          const statusText = !item.isEnabled
            ? 'Paused'
            : blockedNow
            ? `Active now · ${strictMode ? 'Strict mode' : 'Flexible'}`
            : `Scheduled · ${strictMode ? 'Strict mode' : 'Flexible'}`;

          return (
            <View
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}>
              <View style={styles.topRow}>
                {uri ? (
                  <Image source={{ uri }} style={styles.appIcon} />
                ) : (
                  <View
                    style={[
                      styles.appBadge,
                      { backgroundColor: badgeColorFor(item.packageName) },
                    ]}>
                    <Text style={styles.appBadgeLetter}>
                      {(item.appLabel.trim()[0] ?? '?').toUpperCase()}
                    </Text>
                  </View>
                )}

                <View style={styles.info}>
                  <View style={styles.titleRow}>
                    <Text
                      style={[styles.appName, { color: colors.text }]}
                      numberOfLines={1}>
                      {item.appLabel}
                    </Text>
                    {blockedNow ? (
                      <Image
                        source={lockTealIcon}
                        style={[
                          styles.inlineLock,
                          { tintColor: colors.primary },
                        ]}
                        resizeMode="contain"
                      />
                    ) : null}
                  </View>
                  <Text
                    style={[styles.schedule, { color: colors.textSecondary }]}>
                    {formatMinutes(item.startMinutes)} –{' '}
                    {formatMinutes(item.endMinutes)} ·{' '}
                    {formatDaysSummary(item.daysBitmask)}
                  </Text>
                </View>

                <TouchableOpacity
                  activeOpacity={0.8}
                  disabled={strictLocked}
                  onPress={() => handleToggle(item, !item.isEnabled)}
                  style={[
                    styles.toggleTrack,
                    {
                      backgroundColor: item.isEnabled
                        ? colors.primaryButton
                        : colors.toggleOff,
                    },
                    strictLocked && styles.toggleDisabled,
                  ]}>
                  <View
                    style={[
                      styles.toggleKnob,
                      item.isEnabled && styles.toggleKnobOn,
                    ]}
                  />
                </TouchableOpacity>
              </View>

              <View
                style={[styles.divider, { backgroundColor: colors.divider }]}
              />

              {item.reason.trim().length > 0 ? (
                <Text style={[styles.reason, { color: colors.textSecondary }]} numberOfLines={2}>
                  “{item.reason.trim()}”
                </Text>
              ) : null}

              <Text
                style={[
                  styles.statusText,
                  {
                    color:
                      blockedNow && strictMode
                        ? colors.primary
                        : colors.textMuted,
                  },
                  blockedNow && strictMode && styles.statusTextActiveStrict,
                ]}>
                {statusText}
              </Text>

              <View style={styles.actionsRow}>
                <TouchableOpacity
                  style={[styles.editPill, { backgroundColor: colors.pillBg }]}
                  activeOpacity={0.75}
                  disabled={strictLocked}
                  onPress={() => onEditRule(item)}>
                  <Image
                    source={strictLocked ? lockDarkIcon : editIcon}
                    style={[styles.actionIcon, { tintColor: colors.text }]}
                    resizeMode="contain"
                  />
                  <Text style={[styles.editPillText, { color: colors.text }]}>
                    {strictLocked ? 'Locked' : 'Edit'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.deleteAction,
                    strictLocked && styles.deleteActionLocked,
                  ]}
                  activeOpacity={0.75}
                  onPress={() => confirmDelete(item, strictLocked)}>
                  <Image
                    source={trashIcon}
                    style={[styles.actionIcon, { tintColor: colors.text }]}
                    resizeMode="contain"
                  />
                  <Text
                    style={[styles.deleteActionText, { color: colors.text }]}>
                    Delete
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        }}
      />
    </SafeAreaView>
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
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 14,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#121A18',
    letterSpacing: -0.3,
  },
  headerSub: {
    fontSize: 13.5,
    color: '#5C6864',
    marginTop: 1,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0D6E62',
    borderRadius: 22,
    paddingHorizontal: 18,
    paddingVertical: 10,
    gap: 6,
  },
  addPlus: {
    color: '#FFFFFF',
    fontSize: 18,
    lineHeight: 18,
    fontWeight: '500',
  },
  addText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '700',
  },
  listContent: {
    paddingHorizontal: 18,
    paddingBottom: 28,
    gap: 14,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E5E3DC',
    padding: 16,
    shadowColor: '#121A18',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  appIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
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
  info: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  appName: {
    fontSize: 16.5,
    fontWeight: '700',
    color: '#121A18',
    flexShrink: 1,
  },
  inlineLock: {
    width: 14,
    height: 14,
  },
  schedule: {
    fontSize: 13.5,
    lineHeight: 19,
    color: '#5C6864',
    marginTop: 2,
  },
  toggleTrack: {
    width: 46,
    height: 27,
    borderRadius: 14,
    backgroundColor: '#D4D6D1',
    padding: 2.5,
    justifyContent: 'center',
  },
  toggleTrackOn: {
    backgroundColor: '#0D6E62',
  },
  toggleDisabled: {
    opacity: 0.6,
  },
  toggleKnob: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 1.5,
    elevation: 1,
  },
  toggleKnobOn: {
    alignSelf: 'flex-end',
  },
  divider: {
    height: 1,
    backgroundColor: '#ECEAE3',
    marginVertical: 12,
  },
  reason: {
    fontSize: 14,
    color: '#5C6864',
    marginBottom: 4,
  },
  statusText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#6C7672',
  },
  statusTextActiveStrict: {
    color: '#0D6E62',
    fontWeight: '700',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 12,
  },
  editPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ECEBE5',
    borderRadius: 21,
    height: 42,
    gap: 8,
  },
  editPillText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#121A18',
  },
  deleteAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 42,
    gap: 8,
  },
  deleteActionLocked: {
    opacity: 0.45,
  },
  deleteActionText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#121A18',
  },
  actionIcon: {
    width: 16,
    height: 16,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E5E3DC',
    padding: 24,
    gap: 6,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#121A18',
  },
  emptyDesc: {
    fontSize: 14,
    color: '#5C6864',
  },
});
