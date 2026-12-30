import React, { useEffect, useState } from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTheme } from '../theme/useTheme';

const REQUIRED_PHRASE = 'PAUSE MY FOCUS';

interface Props {
  visible: boolean;
  appLabel: string;
  remainingToday: number;
  onDismiss: () => void;
  onConfirm: () => Promise<void>;
}

export function EmergencyUnlockModal({
  visible,
  appLabel,
  remainingToday,
  onDismiss,
  onConfirm,
}: Props) {
  const { colors } = useTheme();
  const [secondsLeft, setSecondsLeft] = useState(15);
  const [phrase, setPhrase] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!visible) {
      return;
    }
    setSecondsLeft(15);
    setPhrase('');
    setSubmitting(false);

    const timer = setInterval(() => {
      setSecondsLeft(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [visible]);

  const phraseMatches =
    phrase.trim().toUpperCase() === REQUIRED_PHRASE;
  const canConfirm =
    remainingToday > 0 && secondsLeft === 0 && phraseMatches && !submitting;

  const handleConfirm = async () => {
    if (!canConfirm) {
      return;
    }
    setSubmitting(true);
    try {
      await onConfirm();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onDismiss}>
      <View style={[styles.backdrop, { backgroundColor: colors.backdrop }]}>
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <Text style={[styles.title, { color: colors.text }]}>
            Emergency Unlock: {appLabel}
          </Text>
          <Text style={[styles.body, { color: colors.textSecondary }]}>
            Unlocks {appLabel} for 5 minutes, then automatically locks it again.
          </Text>
          <Text style={[styles.remaining, { color: colors.primary }]}>
            Remaining today: {remainingToday}
          </Text>

          {remainingToday <= 0 ? (
            <Text style={[styles.errorText, { color: colors.danger }]}>
              You have used all emergency unlocks for today.
            </Text>
          ) : (
            <>
              <Text style={[styles.prompt, { color: colors.text }]}>
                {secondsLeft > 0
                  ? `Wait ${secondsLeft} seconds before unlocking…`
                  : `Type "${REQUIRED_PHRASE}" below to confirm:`}
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    borderColor: colors.inputBorder,
                    backgroundColor:
                      secondsLeft > 0 ? colors.surfaceMuted : colors.inputBg,
                    color: colors.text,
                  },
                ]}
                editable={secondsLeft === 0}
                value={phrase}
                onChangeText={setPhrase}
                placeholder={REQUIRED_PHRASE}
                placeholderTextColor={colors.placeholder}
                autoCapitalize="characters"
              />
            </>
          )}

          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onDismiss}>
              <Text
                style={[styles.cancelText, { color: colors.textSecondary }]}>
                Keep Blocked
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.confirmBtn,
                {
                  backgroundColor: canConfirm
                    ? colors.primaryButton
                    : colors.primaryMuted,
                },
              ]}
              disabled={!canConfirm}
              onPress={handleConfirm}>
              <Text style={styles.confirmText}>
                {secondsLeft > 0 ? `Wait (${secondsLeft}s)` : 'Unlock 5 min'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    borderRadius: 18,
    padding: 20,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
  },
  body: {
    fontSize: 14,
    marginBottom: 8,
  },
  remaining: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 12,
  },
  prompt: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  errorText: {
    fontSize: 14,
    marginBottom: 12,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    marginBottom: 16,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  cancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  cancelText: {
    fontSize: 14,
    fontWeight: '600',
  },
  confirmBtn: {
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  confirmText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

