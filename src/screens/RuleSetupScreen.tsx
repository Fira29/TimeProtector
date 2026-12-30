import React, { useMemo, useState } from 'react';
import {
  Alert,
  Image,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WheelTimePickerModal } from '../components/WheelTimePickerModal';
import { useBlockerStore } from '../store/useBlockerStore';
import { useTheme } from '../theme/useTheme';
import {
  ALL_DAYS_MASK,
  DAY_LABELS,
  formatMinutes,
  hasDay,
  isRuleBlockedAt,
  toggleDay,
} from '../utils/timeRules';

const clockIcon = require('../assets/icon-clock.png');
const MAX_REASON_LENGTH = 120;

const BADGE_PALETTE = [
  '#2F5878',
  '#7D4E6D',
  '#3C5C84',
  '#8F4843',
  '#2F6B7A',
  '#4B6656',
];

function badgeColorFor(pkg: string): string {
  let hash = 0;
  for (let i = 0; i < pkg.length; i += 1) {
    hash = (hash * 31 + pkg.charCodeAt(i)) % 100000;
  }
  return BADGE_PALETTE[Math.abs(hash) % BADGE_PALETTE.length];
}

interface Props {
  packageName: string;
  appLabel: string;
  selectedApps?: { packageName: string; appLabel: string }[];
  onBack: () => void;
  onSaved: () => void;
}

export function RuleSetupScreen({
  packageName,
  appLabel,
  selectedApps,
  onBack,
  onSaved,
}: Props) {
  const targets =
    selectedApps && selectedApps.length > 0
      ? selectedApps
      : [{ packageName, appLabel }];
  const isSingle = targets.length === 1;
  const primaryTarget = targets[0];

  const rules = useBlockerStore(s => s.rules);
  const { colors } = useTheme();
  const installedApps = useBlockerStore(s => s.installedApps);
  const settings = useBlockerStore(s => s.settings);
  const saveRule = useBlockerStore(s => s.saveRule);
  const deleteRule = useBlockerStore(s => s.deleteRule);
  const setStrictMode = useBlockerStore(s => s.setStrictMode);

  const existing = useMemo(
    () =>
      isSingle
        ? rules.find(r => r.packageName === primaryTarget.packageName)
        : undefined,
    [isSingle, rules, primaryTarget.packageName],
  );

  const primaryIconUri = useMemo(() => {
    const match = installedApps.find(
      a => a.packageName === primaryTarget.packageName,
    );
    return match?.iconUri ?? null;
  }, [installedApps, primaryTarget.packageName]);

  const [startMinutes, setStartMinutes] = useState(
    existing?.startMinutes ?? 21 * 60,
  );
  const [endMinutes, setEndMinutes] = useState(existing?.endMinutes ?? 6 * 60);
  const [daysBitmask, setDaysBitmask] = useState(
    existing?.daysBitmask ?? ALL_DAYS_MASK,
  );
  const [reason, setReason] = useState(existing?.reason ?? '');
  const [strictDraft, setStrictDraft] = useState(settings.strictModeEnabled);
  const [saving, setSaving] = useState(false);
  const [pickerTarget, setPickerTarget] = useState<'start' | 'end' | null>(
    null,
  );

  const isOvernight = startMinutes > endMinutes;
  const hasActiveBlockedRule = rules.some(r => isRuleBlockedAt(r, new Date()));
  const strictToggleLocked = settings.strictModeEnabled && hasActiveBlockedRule;

  const summarySubtitle = isOvernight
    ? `Overnight · Blocked until tomorrow ${formatMinutes(endMinutes)}`
    : `Same day · Blocked until ${formatMinutes(endMinutes)}`;

  const handleSave = async () => {
    if (startMinutes === endMinutes) {
      Alert.alert('Invalid range', 'Start and end time must be different.');
      return;
    }
    setSaving(true);
    try {
      for (const target of targets) {
        await saveRule({
          packageName: target.packageName,
          appLabel: target.appLabel,
          startMinutes,
          endMinutes,
          daysBitmask: daysBitmask === 0 ? ALL_DAYS_MASK : daysBitmask,
          reason: reason.trim(),
          isEnabled: isSingle ? existing?.isEnabled ?? true : true,
        });
      }
      if (strictDraft !== settings.strictModeEnabled && !strictToggleLocked) {
        await setStrictMode(strictDraft);
      }
      onSaved();
    } catch (err: any) {
      Alert.alert('Cannot save rule', err?.message ?? 'Unknown error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await deleteRule(primaryTarget.packageName);
      onSaved();
    } catch (err: any) {
      Alert.alert('Cannot delete rule', err?.message ?? 'Unknown error');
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
        <TouchableOpacity
          style={styles.backBtn}
          onPress={onBack}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <View style={[styles.chevron, { borderColor: colors.text }]} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          Rule setup
        </Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <View
          style={[
            styles.summaryCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          {isSingle && primaryIconUri ? (
            <Image source={{ uri: primaryIconUri }} style={styles.appIcon} />
          ) : (
            <View
              style={[
                styles.appBadge,
                { backgroundColor: badgeColorFor(primaryTarget.packageName) },
              ]}>
              <Text style={styles.appBadgeLetter}>
                {isSingle
                  ? (primaryTarget.appLabel.trim()[0] ?? '?').toUpperCase()
                  : String(targets.length)}
              </Text>
            </View>
          )}
          <View style={styles.summaryInfo}>
            <Text
              style={[styles.summaryTitle, { color: colors.text }]}
              numberOfLines={1}>
              {isSingle
                ? primaryTarget.appLabel
                : `${targets.length} apps selected`}
            </Text>
            <Text
              style={[styles.summarySubtitle, { color: colors.textSecondary }]}>
              {summarySubtitle}
            </Text>
          </View>
        </View>

        <View style={styles.timeSection}>
          <View style={styles.timeRow}>
            <View style={styles.timeCol}>
              <Text
                style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                Start time
              </Text>
              <TouchableOpacity
                style={[
                  styles.timeBox,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.inputBorder,
                  },
                ]}
                activeOpacity={0.75}
                onPress={() => setPickerTarget('start')}>
                <Text style={[styles.timeText, { color: colors.text }]}>
                  {formatMinutes(startMinutes)}
                </Text>
                <Image
                  source={clockIcon}
                  style={[styles.clockIcon, { tintColor: colors.primary }]}
                  resizeMode="contain"
                />
              </TouchableOpacity>
            </View>

            <View style={styles.timeCol}>
              <Text
                style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                End time
              </Text>
              <TouchableOpacity
                style={[
                  styles.timeBox,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.inputBorder,
                  },
                ]}
                activeOpacity={0.75}
                onPress={() => setPickerTarget('end')}>
                <Text style={[styles.timeText, { color: colors.text }]}>
                  {formatMinutes(endMinutes)}
                </Text>
                <Image
                  source={clockIcon}
                  style={[styles.clockIcon, { tintColor: colors.primary }]}
                  resizeMode="contain"
                />
              </TouchableOpacity>
            </View>
          </View>

          {isOvernight && (
            <Text style={[styles.overnightNote, { color: colors.primary }]}>
              Crosses midnight — will say “Blocked until tomorrow{' '}
              {formatMinutes(endMinutes)}”.
            </Text>
          )}
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
            Repeat on
          </Text>
          <View style={styles.daysRow}>
            {DAY_LABELS.map((label, idx) => {
              const selected = hasDay(daysBitmask, idx);
              return (
                <TouchableOpacity
                  key={label}
                  style={[
                    styles.dayChip,
                    {
                      backgroundColor: selected
                        ? colors.primarySoft
                        : colors.surface,
                      borderColor: selected
                        ? colors.primary
                        : colors.inputBorder,
                    },
                  ]}
                  activeOpacity={0.75}
                  onPress={() => setDaysBitmask(toggleDay(daysBitmask, idx))}>
                  <Text
                    style={[
                      styles.dayText,
                      {
                        color: selected
                          ? colors.primary
                          : colors.textSecondary,
                      },
                      selected && styles.dayTextSelected,
                    ]}>
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={styles.fieldGroup}>
          <View style={styles.reasonHeader}>
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
              Why do you want to block this?
            </Text>
            <Text style={[styles.charCount, { color: colors.textMuted }]}>
              {reason.length}/{MAX_REASON_LENGTH}
            </Text>
          </View>
          <TextInput
            style={[
              styles.reasonInput,
              {
                backgroundColor: colors.inputBg,
                borderColor: colors.inputBorder,
                color: colors.text,
              },
            ]}
            value={reason}
            onChangeText={val => setReason(val.slice(0, MAX_REASON_LENGTH))}
            placeholder="I want to sleep better"
            placeholderTextColor={colors.placeholder}
            multiline
            maxLength={MAX_REASON_LENGTH}
            textAlignVertical="top"
          />
        </View>

        <View
          style={[
            styles.strictCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          <View style={styles.strictTextCol}>
            <Text style={[styles.strictTitle, { color: colors.text }]}>
              Strict mode
            </Text>
            <Text style={[styles.strictDesc, { color: colors.textSecondary }]}>
              Locks editing and emergency unlock while a block is active.
            </Text>
          </View>
          <Switch
            value={strictDraft}
            disabled={strictToggleLocked}
            onValueChange={setStrictDraft}
            trackColor={{ false: colors.toggleOff, true: colors.primaryMuted }}
            thumbColor={strictDraft ? colors.primary : '#FFFFFF'}
          />
        </View>

        {existing && (
          <TouchableOpacity
            style={[styles.deleteBtn, { borderColor: colors.danger }]}
            activeOpacity={0.8}
            onPress={handleDelete}>
            <Text style={[styles.deleteText, { color: colors.danger }]}>
              Delete rule
            </Text>
          </TouchableOpacity>
        )}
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
            styles.saveCta,
            {
              backgroundColor:
                saving || startMinutes === endMinutes
                  ? colors.primaryMuted
                  : colors.primaryButton,
            },
          ]}
          activeOpacity={0.85}
          disabled={saving || startMinutes === endMinutes}
          onPress={handleSave}>
          <Text style={styles.saveCtaText}>Save block rule</Text>
        </TouchableOpacity>
      </View>

      <WheelTimePickerModal
        visible={pickerTarget !== null}
        title={pickerTarget === 'start' ? 'Start time' : 'End time'}
        minutes={pickerTarget === 'start' ? startMinutes : endMinutes}
        onDismiss={() => setPickerTarget(null)}
        onConfirm={nextMinutes => {
          if (pickerTarget === 'start') {
            setStartMinutes(nextMinutes);
          } else if (pickerTarget === 'end') {
            setEndMinutes(nextMinutes);
          }
          setPickerTarget(null);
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
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  chevron: {
    width: 11,
    height: 11,
    borderLeftWidth: 2.2,
    borderBottomWidth: 2.2,
    borderColor: '#121A18',
    transform: [{ rotate: '45deg' }, { translateX: 2 }],
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#121A18',
    letterSpacing: -0.3,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 24,
    gap: 20,
  },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E3DC',
    padding: 16,
    gap: 14,
    shadowColor: '#121A18',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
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
  summaryInfo: {
    flex: 1,
  },
  summaryTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#121A18',
  },
  summarySubtitle: {
    fontSize: 13.5,
    lineHeight: 19,
    color: '#5C6864',
    marginTop: 2,
  },
  timeSection: {
    gap: 10,
  },
  timeRow: {
    flexDirection: 'row',
    gap: 12,
  },
  timeCol: {
    flex: 1,
    gap: 6,
  },
  fieldLabel: {
    fontSize: 13.5,
    fontWeight: '500',
    color: '#4E5B57',
  },
  timeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DBD9D1',
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 50,
  },
  timeText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#121A18',
  },
  clockIcon: {
    width: 19,
    height: 19,
  },
  overnightNote: {
    fontSize: 13.5,
    lineHeight: 19,
    fontWeight: '500',
    color: '#0D6E62',
  },
  fieldGroup: {
    gap: 10,
  },
  daysRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  dayChip: {
    borderRadius: 10,
    borderWidth: 1.2,
    borderColor: '#DBD9D1',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  dayChipSelected: {
    backgroundColor: '#E2EEEA',
    borderColor: '#0D6E62',
  },
  dayText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#4B5552',
  },
  dayTextSelected: {
    color: '#0D6E62',
    fontWeight: '700',
  },
  reasonHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  charCount: {
    fontSize: 12.5,
    color: '#6C7672',
  },
  reasonInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DBD9D1',
    borderRadius: 14,
    padding: 14,
    minHeight: 92,
    fontSize: 15,
    color: '#121A18',
    lineHeight: 22,
  },
  strictCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E3DC',
    padding: 16,
    gap: 12,
  },
  strictTextCol: {
    flex: 1,
  },
  strictTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#121A18',
  },
  strictDesc: {
    fontSize: 13,
    color: '#5C6864',
    marginTop: 2,
  },
  deleteBtn: {
    borderWidth: 1,
    borderColor: '#DC2626',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  deleteText: {
    color: '#DC2626',
    fontSize: 14,
    fontWeight: '700',
  },
  bottomBar: {
    backgroundColor: '#F7F6F1',
    borderTopWidth: 1,
    borderTopColor: '#E5E2D9',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 14,
  },
  saveCta: {
    backgroundColor: '#0D6E62',
    borderRadius: 26,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveCtaDisabled: {
    backgroundColor: '#7FAEA8',
  },
  saveCtaText: {
    color: '#FFFFFF',
    fontSize: 15.5,
    fontWeight: '700',
  },
});
