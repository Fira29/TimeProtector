import React, { useMemo, useState } from 'react';
import {
  Image,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DailyAttemptCount, RecentAttemptEvent } from '../native/NativeBlocker';
import { useBlockerStore } from '../store/useBlockerStore';
import { useTheme } from '../theme/useTheme';
import { formatMinutes } from '../utils/timeRules';

const shieldCheckIcon = require('../assets/shield-check.png');
const flameIcon = require('../assets/icon-flame.png');
const shieldWarnIcon = require('../assets/icon-shield-warn.png');

const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MAX_BAR_HEIGHT = 104;
const MIN_BAR_HEIGHT = 8;

function formatSaved(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  if (safe < 60) {
    return `${safe}m`;
  }
  const hrs = Math.floor(safe / 60);
  const rem = safe % 60;
  return rem === 0 ? `${hrs}h` : `${hrs}h ${rem}m`;
}

function buildFallback7Days(todayCount: number): DailyAttemptCount[] {
  const now = new Date();
  const list: DailyAttemptCount[] = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    list.push({
      dateIso: d.toISOString().slice(0, 10),
      dayLabel: SHORT_DAYS[d.getDay()],
      count: i === 0 ? todayCount : 0,
    });
  }
  return list;
}

function formatEventTimestamp(timestampMs: number): string {
  const date = new Date(timestampMs);
  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  ).getTime();
  const startOfYesterday = startOfToday - 24 * 60 * 60 * 1000;
  const timeStr = formatMinutes(date.getHours() * 60 + date.getMinutes());

  if (timestampMs >= startOfToday) {
    return `Today · ${timeStr}`;
  }
  if (timestampMs >= startOfYesterday) {
    return `Yesterday · ${timeStr}`;
  }
  return `${SHORT_DAYS[date.getDay()]} · ${timeStr}`;
}

export function StatsScreen() {
  const stats = useBlockerStore(s => s.stats);
  const { colors } = useTheme();
  const settings = useBlockerStore(s => s.settings);

  const days = useMemo(() => {
    if (stats.last7Days && stats.last7Days.length === 7) {
      return stats.last7Days;
    }
    return buildFallback7Days(stats.todayAttempts);
  }, [stats.last7Days, stats.todayAttempts]);

  const [selectedIndex, setSelectedIndex] = useState(6);
  const selectedDay = days[Math.min(selectedIndex, days.length - 1)] ?? days[0];
  const maxCount = Math.max(1, ...days.map(d => d.count));

  const recentEvents: RecentAttemptEvent[] = stats.recentAttempts ?? [];
  const usedAllUnlocks = settings.remainingEmergencyUnlocksToday === 0;
  const streakSub =
    stats.streakDays === 0
      ? 'Start your streak today'
      : usedAllUnlocks
      ? 'Stay consistent'
      : 'No skipped rules';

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
          Stats &amp; history
        </Text>
        <Text style={[styles.headerSub, { color: colors.textSecondary }]}>
          Last 7 days on this device
        </Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <View style={styles.topRow}>
          <View
            style={[
              styles.statCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              Time saved
            </Text>
            <Text style={[styles.statValue, { color: colors.text }]}>
              {formatSaved(stats.estimatedMinutesSaved)}
            </Text>
            <Text style={[styles.statAccent, { color: colors.primary }]}>
              {stats.totalAttempts} blocked attempt
              {stats.totalAttempts === 1 ? '' : 's'}
            </Text>
          </View>

          <View
            style={[
              styles.statCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}>
            <View style={styles.streakLabelRow}>
              <Image
                source={flameIcon}
                style={[styles.flameIcon, { tintColor: colors.warningText }]}
                resizeMode="contain"
              />
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                Focus streak
              </Text>
            </View>
            <Text style={[styles.statValue, { color: colors.text }]}>
              {stats.streakDays} {stats.streakDays === 1 ? 'day' : 'days'}
            </Text>
            <Text style={[styles.statSubMuted, { color: colors.textMuted }]}>
              {streakSub}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.chartCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          <View style={styles.chartHeader}>
            <Text style={[styles.chartTitle, { color: colors.text }]}>
              Blocked attempts
            </Text>
            <Text style={[styles.chartSummary, { color: colors.primary }]}>
              {selectedDay.dayLabel}: {selectedDay.count} ·{' '}
              {formatSaved(selectedDay.count * 8)} saved
            </Text>
          </View>

          <View style={styles.barsRow}>
            {days.map((day, idx) => {
              const isSelected = idx === selectedIndex;
              const rawHeight =
                day.count === 0
                  ? MIN_BAR_HEIGHT
                  : Math.max(
                      18,
                      Math.round((day.count / maxCount) * MAX_BAR_HEIGHT),
                    );
              return (
                <TouchableOpacity
                  key={day.dateIso}
                  style={styles.barCol}
                  activeOpacity={0.7}
                  onPress={() => setSelectedIndex(idx)}>
                  <Text
                    style={[
                      styles.barCount,
                      {
                        color: isSelected
                          ? colors.primary
                          : colors.textSecondary,
                      },
                      isSelected && styles.barCountSelected,
                    ]}>
                    {day.count}
                  </Text>
                  <View style={styles.barTrack}>
                    <View
                      style={[
                        styles.barFill,
                        {
                          height: rawHeight,
                          backgroundColor: isSelected
                            ? colors.primaryButton
                            : colors.barInactive,
                          borderColor: isSelected
                            ? colors.primaryButton
                            : colors.barInactiveBorder,
                        },
                      ]}
                    />
                  </View>
                  <Text
                    style={[
                      styles.barDay,
                      {
                        color: isSelected ? colors.text : colors.textSecondary,
                      },
                      isSelected && styles.barDaySelected,
                    ]}>
                    {day.dayLabel}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
          Recent events
        </Text>

        <View
          style={[
            styles.eventsCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          {recentEvents.length === 0 ? (
            <View style={styles.emptyEventRow}>
              <View
                style={[
                  styles.eventBadge,
                  { backgroundColor: colors.primarySoft },
                ]}>
                <Image
                  source={shieldCheckIcon}
                  style={[styles.eventIcon, { tintColor: colors.primary }]}
                  resizeMode="contain"
                />
              </View>
              <View style={styles.eventTextCol}>
                <Text style={[styles.eventTitle, { color: colors.text }]}>
                  No recent events yet
                </Text>
                <Text
                  style={[styles.eventDesc, { color: colors.textSecondary }]}>
                  Blocked attempts and emergency unlocks appear here
                  automatically.
                </Text>
              </View>
            </View>
          ) : (
            recentEvents.map((event, idx) => {
              const isEmergency = event.wasEmergencyUnlocked;
              const title = isEmergency
                ? `Emergency unlock · ${event.appLabel}`
                : `Blocked attempt · ${event.appLabel}`;
              const desc = isEmergency
                ? `${formatEventTimestamp(
                    event.timestampMs,
                  )} · Unlocked for 5 minutes, relocked automatically`
                : `${formatEventTimestamp(
                    event.timestampMs,
                  )} · Returned to home screen during your block`;

              return (
                <View key={`${event.packageName}-${event.timestampMs}-${idx}`}>
                  {idx > 0 && (
                    <View
                      style={[
                        styles.divider,
                        { backgroundColor: colors.divider },
                      ]}
                    />
                  )}
                  <View style={styles.eventRow}>
                    <View
                      style={[
                        styles.eventBadge,
                        {
                          backgroundColor: isEmergency
                            ? colors.emergencyBg
                            : colors.primarySoft,
                        },
                      ]}>
                      <Image
                        source={isEmergency ? shieldWarnIcon : shieldCheckIcon}
                        style={[
                          styles.eventIcon,
                          {
                            tintColor: isEmergency
                              ? colors.warningText
                              : colors.primary,
                          },
                        ]}
                        resizeMode="contain"
                      />
                    </View>
                    <View style={styles.eventTextCol}>
                      <Text style={[styles.eventTitle, { color: colors.text }]}>
                        {title}
                      </Text>
                      <Text
                        style={[
                          styles.eventDesc,
                          { color: colors.textSecondary },
                        ]}>
                        {desc}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F7F6F1',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 12,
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
    marginTop: 2,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 4,
    paddingBottom: 28,
    gap: 14,
  },
  topRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    flex: 1,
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
  streakLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  flameIcon: {
    width: 15,
    height: 15,
  },
  statLabel: {
    fontSize: 13.5,
    fontWeight: '500',
    color: '#5C6864',
  },
  statValue: {
    fontSize: 28,
    fontWeight: '800',
    color: '#121A18',
    letterSpacing: -0.5,
    marginTop: 8,
    marginBottom: 6,
  },
  statAccent: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#0D6E62',
  },
  statSubMuted: {
    fontSize: 12.5,
    color: '#6C7672',
  },
  chartCard: {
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
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#121A18',
  },
  chartSummary: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0D6E62',
  },
  barsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
  },
  barCount: {
    fontSize: 12,
    fontWeight: '600',
    color: '#5C6864',
    marginBottom: 6,
  },
  barCountSelected: {
    color: '#0D6E62',
    fontWeight: '800',
  },
  barTrack: {
    height: MAX_BAR_HEIGHT,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  barFill: {
    width: 28,
    borderRadius: 7,
    backgroundColor: '#EAE8E1',
    borderWidth: 1,
    borderColor: '#DFDDD5',
  },
  barFillSelected: {
    backgroundColor: '#0D6E62',
    borderColor: '#0D6E62',
  },
  barDay: {
    fontSize: 12,
    fontWeight: '500',
    color: '#5C6864',
    marginTop: 8,
  },
  barDaySelected: {
    color: '#121A18',
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#5C6864',
    paddingHorizontal: 2,
    marginTop: 2,
  },
  eventsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E5E3DC',
    paddingHorizontal: 16,
    shadowColor: '#121A18',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 14,
    gap: 12,
  },
  emptyEventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 18,
    gap: 12,
  },
  divider: {
    height: 1,
    backgroundColor: '#ECEAE3',
  },
  eventBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  badgeBlock: {
    backgroundColor: '#E2EEEA',
  },
  badgeEmergency: {
    backgroundColor: '#F3E6DA',
  },
  eventIcon: {
    width: 20,
    height: 20,
  },
  eventTextCol: {
    flex: 1,
  },
  eventTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#121A18',
    marginBottom: 3,
  },
  eventDesc: {
    fontSize: 13,
    lineHeight: 18.5,
    color: '#5C6864',
  },
});
