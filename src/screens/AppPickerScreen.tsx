import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  SectionList,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { InstalledApp } from '../native/NativeBlocker';
import { useBlockerStore } from '../store/useBlockerStore';
import { useTheme } from '../theme/useTheme';

const searchIcon = require('../assets/icon-search.png');

const BADGE_PALETTE = [
  '#2F5878',
  '#7D4E6D',
  '#3C5C84',
  '#8F4843',
  '#2F6B7A',
  '#4B6656',
  '#7D6038',
];

function badgeColorFor(pkg: string): string {
  let hash = 0;
  for (let i = 0; i < pkg.length; i += 1) {
    hash = (hash * 31 + pkg.charCodeAt(i)) % 100000;
  }
  return BADGE_PALETTE[Math.abs(hash) % BADGE_PALETTE.length];
}

function categoryForApp(app: InstalledApp): string {
  const pkg = app.packageName.toLowerCase();
  if (pkg.includes('youtube') || pkg.includes('netflix') || pkg.includes('video')) {
    return 'Video';
  }
  if (
    pkg.includes('telegram') ||
    pkg.includes('whatsapp') ||
    pkg.includes('orca') ||
    pkg.includes('messenger') ||
    pkg.includes('snapchat')
  ) {
    return 'Messaging';
  }
  if (app.isSuggestedSocial) {
    return 'Social';
  }
  if (pkg.includes('news') || pkg.includes('feedly') || pkg.includes('reddit')) {
    return 'News';
  }
  if (pkg.includes('game')) {
    return 'Games';
  }
  return 'App';
}

export interface SelectedAppItem {
  packageName: string;
  appLabel: string;
}

interface Props {
  onBack: () => void;
  onContinue: (selected: SelectedAppItem[]) => void;
}

export function AppPickerScreen({ onBack, onContinue }: Props) {
  const installedApps = useBlockerStore(s => s.installedApps);
  const { colors } = useTheme();
  const appsLoading = useBlockerStore(s => s.appsLoading);
  const loadInstalledApps = useBlockerStore(s => s.loadInstalledApps);
  const rules = useBlockerStore(s => s.rules);

  const [query, setQuery] = useState('');
  const [selectedMap, setSelectedMap] = useState<Map<string, SelectedAppItem>>(
    () => new Map(),
  );

  useEffect(() => {
    loadInstalledApps();
  }, [loadInstalledApps]);

  const existingSet = useMemo(
    () => new Set(rules.map(r => r.packageName)),
    [rules],
  );

  const sections = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? installedApps.filter(
          a =>
            a.appLabel.toLowerCase().includes(q) ||
            a.packageName.toLowerCase().includes(q),
        )
      : installedApps;

    const suggested = filtered.filter(a => a.isSuggestedSocial);
    const others = filtered.filter(a => !a.isSuggestedSocial);

    const list: { title: string; data: InstalledApp[] }[] = [];
    if (suggested.length > 0) {
      list.push({ title: 'Suggested social apps', data: suggested });
    }
    if (others.length > 0) {
      list.push({ title: 'More apps', data: others });
    }
    return list;
  }, [installedApps, query]);

  const toggleSelect = (app: InstalledApp) => {
    setSelectedMap(prev => {
      const next = new Map(prev);
      if (next.has(app.packageName)) {
        next.delete(app.packageName);
      } else {
        next.set(app.packageName, {
          packageName: app.packageName,
          appLabel: app.appLabel,
        });
      }
      return next;
    });
  };

  const selectedCount = selectedMap.size;

  const ctaLabel =
    selectedCount === 0
      ? 'Select at least 1 app'
      : selectedCount === 1
      ? 'Continue with 1 app'
      : `Continue with ${selectedCount} apps`;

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
        <View style={styles.headerTextWrap}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            Pick apps
          </Text>
          <Text
            style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
            Choose apps that steal your focus
          </Text>
        </View>
      </View>

      <View style={styles.searchWrap}>
        <View
          style={[
            styles.searchBar,
            {
              backgroundColor: colors.inputBg,
              borderColor: colors.inputBorder,
            },
          ]}>
          <Image
            source={searchIcon}
            style={[styles.searchIcon, { tintColor: colors.textMuted }]}
            resizeMode="contain"
          />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            value={query}
            onChangeText={setQuery}
            placeholder="Search apps"
            placeholderTextColor={colors.placeholder}
            autoCorrect={false}
          />
        </View>
      </View>

      {appsLoading && installedApps.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={item => item.packageName}
          contentContainerStyle={styles.listContent}
          stickySectionHeadersEnabled={false}
          showsVerticalScrollIndicator={false}
          renderSectionHeader={({ section }) => (
            <Text
              style={[styles.sectionHeader, { color: colors.textSecondary }]}>
              {section.title}
            </Text>
          )}
          renderItem={({ item }) => {
            const isSelected = selectedMap.has(item.packageName);
            const hasRule = existingSet.has(item.packageName);
            const category = hasRule
              ? `${categoryForApp(item)} · Already added`
              : categoryForApp(item);

            return (
              <TouchableOpacity
                style={[
                  styles.card,
                  {
                    backgroundColor: isSelected
                      ? colors.selectedCardBg
                      : colors.surface,
                    borderColor: isSelected ? colors.primary : colors.border,
                  },
                ]}
                activeOpacity={0.75}
                onPress={() => toggleSelect(item)}>
                {item.iconUri ? (
                  <Image
                    source={{ uri: item.iconUri }}
                    style={styles.appIcon}
                  />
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
                  <Text
                    style={[styles.appLabel, { color: colors.text }]}
                    numberOfLines={1}>
                    {item.appLabel}
                  </Text>
                  <Text
                    style={[
                      styles.category,
                      {
                        color: hasRule ? colors.primary : colors.textSecondary,
                      },
                      hasRule && styles.categoryAdded,
                    ]}>
                    {category}
                  </Text>
                </View>

                <View
                  style={[
                    styles.checkbox,
                    {
                      borderColor: isSelected
                        ? colors.primaryButton
                        : colors.inputBorder,
                      backgroundColor: isSelected
                        ? colors.primaryButton
                        : colors.inputBg,
                    },
                  ]}>
                  {isSelected ? <View style={styles.checkmark} /> : null}
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}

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
                selectedCount === 0
                  ? colors.primaryMuted
                  : colors.primaryButton,
            },
          ]}
          activeOpacity={0.85}
          disabled={selectedCount === 0}
          onPress={() => onContinue(Array.from(selectedMap.values()))}>
          <Text style={styles.bottomCtaText}>{ctaLabel}</Text>
        </TouchableOpacity>
      </View>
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
  searchWrap: {
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DBD9D1',
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 46,
    gap: 10,
  },
  searchIcon: {
    width: 18,
    height: 18,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#121A18',
    paddingVertical: 0,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  sectionHeader: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#5C6864',
    paddingTop: 14,
    paddingBottom: 8,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E3DC',
    padding: 13,
    marginBottom: 10,
    gap: 14,
    shadowColor: '#121A18',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  cardSelected: {
    borderColor: '#0D6E62',
    backgroundColor: '#F3FAF8',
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
  appLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#121A18',
  },
  category: {
    fontSize: 13,
    color: '#5C6864',
    marginTop: 2,
  },
  categoryAdded: {
    color: '#0D6E62',
    fontWeight: '600',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 1.6,
    borderColor: '#C2C7C4',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: {
    backgroundColor: '#0D6E62',
    borderColor: '#0D6E62',
  },
  checkmark: {
    width: 11,
    height: 6,
    borderLeftWidth: 2,
    borderBottomWidth: 2,
    borderColor: '#FFFFFF',
    transform: [{ rotate: '-45deg' }, { translateY: -1 }],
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
  bottomCtaDisabled: {
    backgroundColor: '#7FAEA8',
  },
  bottomCtaText: {
    color: '#FFFFFF',
    fontSize: 15.5,
    fontWeight: '700',
  },
});
