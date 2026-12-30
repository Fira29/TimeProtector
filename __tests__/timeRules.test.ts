import {
  ALL_DAYS_MASK,
  isBlockedNow,
  isRuleBlockedAt,
  jsDayToMaskIndex,
} from '../src/utils/timeRules';

describe('timeRules', () => {
  test('overnight range 21:00 to 06:00 matches README truth table', () => {
    const start = 21 * 60; // 21:00
    const end = 6 * 60; // 06:00

    expect(isBlockedNow(start, end, 20 * 60 + 59)).toBe(false); // 20:59
    expect(isBlockedNow(start, end, 21 * 60)).toBe(true); // 21:00
    expect(isBlockedNow(start, end, 23 * 60 + 30)).toBe(true); // 23:30
    expect(isBlockedNow(start, end, 2 * 60)).toBe(true); // 02:00
    expect(isBlockedNow(start, end, 6 * 60)).toBe(false); // 06:00
    expect(isBlockedNow(start, end, 7 * 60)).toBe(false); // 07:00
  });

  test('same-day range 08:00 to 12:00 uses half-open interval', () => {
    const start = 8 * 60;
    const end = 12 * 60;

    expect(isBlockedNow(start, end, 7 * 60 + 59)).toBe(false);
    expect(isBlockedNow(start, end, 8 * 60)).toBe(true);
    expect(isBlockedNow(start, end, 11 * 60 + 59)).toBe(true);
    expect(isBlockedNow(start, end, 12 * 60)).toBe(false);
  });

  test('overnight rule anchored to start day continues past midnight', () => {
    const fridayIdx = jsDayToMaskIndex(5); // Friday
    const rule = {
      startMinutes: 21 * 60,
      endMinutes: 6 * 60,
      daysBitmask: 1 << fridayIdx,
      isEnabled: true,
    };

    const fridayNight = new Date(2026, 11, 25, 22, 30); // Fri Dec 25, 2026
    const saturdayMorning = new Date(2026, 11, 26, 2, 0); // Sat Dec 26, 2026
    const saturdayRelease = new Date(2026, 11, 26, 6, 0); // Sat 06:00
    const thursdayNight = new Date(2026, 11, 24, 22, 0); // Thu

    expect(isRuleBlockedAt(rule, fridayNight)).toBe(true);
    expect(isRuleBlockedAt(rule, saturdayMorning)).toBe(true);
    expect(isRuleBlockedAt(rule, saturdayRelease)).toBe(false);
    expect(isRuleBlockedAt(rule, thursdayNight)).toBe(false);
  });

  test('temporary emergency unlock pauses block until expiry timestamp', () => {
    const night = new Date(2026, 11, 25, 23, 0);
    const rule = {
      startMinutes: 21 * 60,
      endMinutes: 6 * 60,
      daysBitmask: ALL_DAYS_MASK,
      isEnabled: true,
      temporaryUnlockUntilMs: night.getTime() + 60_000,
    };

    expect(isRuleBlockedAt(rule, night)).toBe(false);
    const afterExpiry = new Date(night.getTime() + 60_000);
    expect(isRuleBlockedAt(rule, afterExpiry)).toBe(true);
  });
});

