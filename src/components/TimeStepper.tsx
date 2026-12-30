import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Colors } from '../theme/colors';
import { formatMinutes } from '../utils/timeRules';

interface Props {
  label: string;
  minutes: number;
  onChange: (nextMinutes: number) => void;
}

export function TimeStepper({ label, minutes, onChange }: Props) {
  const adjust = (delta: number) => {
    const next = (minutes + delta + 1440) % 1440;
    onChange(next);
  };

  return (
    <View style={styles.card}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.timeValue}>{formatMinutes(minutes)}</Text>
      <View style={styles.row}>
        <TouchableOpacity style={styles.stepBtn} onPress={() => adjust(-60)}>
          <Text style={styles.stepText}>-1h</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.stepBtn} onPress={() => adjust(-5)}>
          <Text style={styles.stepText}>-5m</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.stepBtn} onPress={() => adjust(5)}>
          <Text style={styles.stepText}>+5m</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.stepBtn} onPress={() => adjust(60)}>
          <Text style={styles.stepText}>+1h</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  timeValue: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 10,
  },
  row: {
    flexDirection: 'row',
    gap: 6,
  },
  stepBtn: {
    backgroundColor: Colors.surfaceMuted,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 8,
  },
  stepText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.primary,
  },
});

