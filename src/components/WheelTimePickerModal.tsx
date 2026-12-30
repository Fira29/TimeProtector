import React, { useEffect, useRef, useState } from 'react';
import {
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTheme } from '../theme/useTheme';

const ITEM_HEIGHT = 44;
const VISIBLE_ROWS = 5;
const WHEEL_HEIGHT = ITEM_HEIGHT * VISIBLE_ROWS;
const SPACER_HEIGHT = ITEM_HEIGHT * 2;

const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1));
const MINUTES = Array.from({ length: 60 }, (_, i) =>
  String(i).padStart(2, '0'),
);
const PERIODS = ['AM', 'PM'];

interface WheelColumnProps {
  items: string[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  width: number;
}

function WheelColumn({
  items,
  selectedIndex,
  onSelect,
  width,
}: WheelColumnProps) {
  const { colors } = useTheme();
  const scrollRef = useRef<ScrollView>(null);
  const didInitRef = useRef(false);

  useEffect(() => {
    if (!didInitRef.current) {
      didInitRef.current = true;
      const y = selectedIndex * ITEM_HEIGHT;
      requestAnimationFrame(() => {
        scrollRef.current?.scrollTo({ y, animated: false });
      });
    }
  }, [selectedIndex]);

  const handleScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetY = e.nativeEvent.contentOffset.y;
    const rawIdx = Math.round(offsetY / ITEM_HEIGHT);
    const clamped = Math.max(0, Math.min(items.length - 1, rawIdx));
    if (clamped !== selectedIndex) {
      onSelect(clamped);
    }
  };

  const handleTapItem = (index: number) => {
    onSelect(index);
    scrollRef.current?.scrollTo({
      y: index * ITEM_HEIGHT,
      animated: true,
    });
  };

  return (
    <View style={[styles.column, { width }]}>
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM_HEIGHT}
        decelerationRate="fast"
        overScrollMode="never"
        nestedScrollEnabled
        onMomentumScrollEnd={handleScrollEnd}
        onScrollEndDrag={e => {
          // If drag ends without momentum, still snap selection cleanly.
          const vy = Math.abs(e.nativeEvent.velocity?.y ?? 0);
          if (vy < 0.05) {
            handleScrollEnd(e);
          }
        }}
        contentContainerStyle={{
          paddingTop: SPACER_HEIGHT,
          paddingBottom: SPACER_HEIGHT,
        }}>
        {items.map((label, idx) => {
          const distance = Math.abs(idx - selectedIndex);
          const textStyle =
            distance === 0
              ? [styles.itemSelected, { color: colors.text }]
              : distance === 1
              ? [styles.itemNear, { color: colors.textSecondary }]
              : [styles.itemFar, { color: colors.textMuted }];

          return (
            <TouchableOpacity
              key={label}
              activeOpacity={0.7}
              style={styles.item}
              onPress={() => handleTapItem(idx)}>
              <Text style={textStyle}>{label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

interface Props {
  visible: boolean;
  title: string;
  minutes: number;
  onDismiss: () => void;
  onConfirm: (nextMinutes: number) => void;
}

export function WheelTimePickerModal({
  visible,
  title,
  minutes,
  onDismiss,
  onConfirm,
}: Props) {
  const { colors } = useTheme();
  const initialHour24 = Math.floor(minutes / 60);
  const initialMinute = minutes % 60;
  const initialPeriodIdx = initialHour24 >= 12 ? 1 : 0;
  const initialHour12 =
    initialHour24 % 12 === 0 ? 12 : initialHour24 % 12;

  const [hourIdx, setHourIdx] = useState(initialHour12 - 1);
  const [minuteIdx, setMinuteIdx] = useState(initialMinute);
  const [periodIdx, setPeriodIdx] = useState(initialPeriodIdx);
  const [sessionKey, setSessionKey] = useState(0);

  useEffect(() => {
    if (visible) {
      const h24 = Math.floor(minutes / 60);
      const m = minutes % 60;
      const pIdx = h24 >= 12 ? 1 : 0;
      const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
      setHourIdx(h12 - 1);
      setMinuteIdx(m);
      setPeriodIdx(pIdx);
      setSessionKey(k => k + 1);
    }
  }, [visible, minutes]);

  const handleConfirm = () => {
    const h12 = hourIdx + 1;
    const isPm = periodIdx === 1;
    const h24 = isPm ? (h12 === 12 ? 12 : h12 + 12) : h12 === 12 ? 0 : h12;
    onConfirm(h24 * 60 + minuteIdx);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onDismiss}>
      <View style={[styles.backdrop, { backgroundColor: colors.backdrop }]}>
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <Text style={[styles.title, { color: colors.text }]}>{title}</Text>

          <View style={styles.wheelWrap}>
            <View
              pointerEvents="none"
              style={[
                styles.selectionBand,
                { backgroundColor: colors.primarySoft },
              ]}
            />
            <WheelColumn
              key={`h-${sessionKey}`}
              items={HOURS}
              selectedIndex={hourIdx}
              onSelect={setHourIdx}
              width={72}
            />
            <Text style={[styles.colon, { color: colors.text }]}>:</Text>
            <WheelColumn
              key={`m-${sessionKey}`}
              items={MINUTES}
              selectedIndex={minuteIdx}
              onSelect={setMinuteIdx}
              width={72}
            />
            <WheelColumn
              key={`p-${sessionKey}`}
              items={PERIODS}
              selectedIndex={periodIdx}
              onSelect={setPeriodIdx}
              width={76}
            />
          </View>

          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onDismiss}>
              <Text
                style={[styles.cancelText, { color: colors.textSecondary }]}>
                Cancel
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.doneBtn,
                { backgroundColor: colors.primaryButton },
              ]}
              onPress={handleConfirm}>
              <Text style={styles.doneText}>Done</Text>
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
    backgroundColor: 'rgba(10, 18, 16, 0.65)',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    paddingTop: 22,
    paddingBottom: 18,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: '#121A18',
    marginBottom: 12,
  },
  wheelWrap: {
    height: WHEEL_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    width: '100%',
  },
  selectionBand: {
    position: 'absolute',
    left: 6,
    right: 6,
    top: SPACER_HEIGHT,
    height: ITEM_HEIGHT,
    borderRadius: 12,
    backgroundColor: '#E2EEEA',
  },
  column: {
    height: WHEEL_HEIGHT,
  },
  item: {
    height: ITEM_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemSelected: {
    fontSize: 24,
    fontWeight: '700',
    color: '#121A18',
  },
  itemNear: {
    fontSize: 19,
    fontWeight: '500',
    color: '#5C6864',
    opacity: 0.75,
  },
  itemFar: {
    fontSize: 15,
    fontWeight: '400',
    color: '#8D9692',
    opacity: 0.4,
  },
  colon: {
    fontSize: 24,
    fontWeight: '700',
    color: '#121A18',
    width: 16,
    textAlign: 'center',
    paddingBottom: 2,
  },
  actions: {
    flexDirection: 'row',
    alignSelf: 'stretch',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 18,
  },
  cancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  cancelText: {
    fontSize: 14.5,
    fontWeight: '600',
    color: '#5C6864',
  },
  doneBtn: {
    backgroundColor: '#0D6E62',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  doneText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
