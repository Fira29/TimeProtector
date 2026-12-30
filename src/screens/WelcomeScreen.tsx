import React, { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useBlockerStore } from '../store/useBlockerStore';
import { useTheme } from '../theme/useTheme';

const shieldCheckIcon = require('../assets/shield-check.png');

interface Props {
  onGetStarted: () => void;
}

export function WelcomeScreen({ onGetStarted }: Props) {
  const { colors } = useTheme();
  const savedName = useBlockerStore(s => s.userName);
  const setUserName = useBlockerStore(s => s.setUserName);
  const t = useBlockerStore(s => s.t)();
  const [name, setName] = useState(savedName);

  const handleContinue = async () => {
    await setUserName(name.trim());
    onGetStarted();
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}>
      <StatusBar
        barStyle={colors.statusBarStyle}
        backgroundColor={colors.background}
      />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={styles.container}>
          <View style={styles.hero}>
            <View
              style={[
                styles.iconBadge,
                { backgroundColor: colors.primarySoft },
              ]}>
              <Image
                source={shieldCheckIcon}
                style={[styles.iconImage, { tintColor: colors.primary }]}
                resizeMode="contain"
              />
            </View>
            <Text style={[styles.title, { color: colors.text }]}>
              {t.appName}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {t.welcomeTagline}
            </Text>
          </View>

          <View style={styles.bottomSection}>
            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
              {t.welcomeNameLabel}
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: colors.inputBg,
                  borderColor: colors.inputBorder,
                  color: colors.text,
                },
              ]}
              value={name}
              onChangeText={setName}
              placeholder={t.welcomeNamePlaceholder}
              placeholderTextColor={colors.placeholder}
              returnKeyType="done"
              onSubmitEditing={handleContinue}
              autoCapitalize="words"
              autoCorrect={false}
            />
            <Text style={[styles.privacyNote, { color: colors.textMuted }]}>
              {t.welcomePrivacyNote}
            </Text>

            <TouchableOpacity
              style={[
                styles.ctaButton,
                { backgroundColor: colors.primaryButton },
              ]}
              activeOpacity={0.85}
              onPress={handleContinue}>
              <Text style={styles.ctaText}>{t.welcomeGetStarted}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F7F6F1',
  },
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 56,
    paddingBottom: 24,
  },
  hero: {
    alignItems: 'flex-start',
  },
  iconBadge: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: '#E1EAE6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 28,
  },
  iconImage: {
    width: 34,
    height: 34,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: '#121A18',
    letterSpacing: -0.6,
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 18,
    lineHeight: 26,
    color: '#5C6864',
    fontWeight: '400',
    maxWidth: 300,
  },
  bottomSection: {
    width: '100%',
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#46514E',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DBD9D1',
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 54,
    fontSize: 16,
    fontWeight: '600',
    color: '#121A18',
  },
  privacyNote: {
    fontSize: 13,
    lineHeight: 19,
    color: '#5F6B67',
    marginTop: 10,
    marginBottom: 22,
  },
  ctaButton: {
    backgroundColor: '#0D6E62',
    borderRadius: 27,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
