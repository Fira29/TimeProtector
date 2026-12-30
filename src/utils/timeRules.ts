export const ALL_DAYS_MASK = 0b1111111;

// Monday = 0 ... Sunday = 6 (matches Kotlin DayOfWeek.value - 1)
export const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export function jsDayToMaskIndex(jsGetDay: number): number {
  // Date.getDay(): 0 = Sun, 1 = Mon, ..., 6 = Sat
  return jsGetDay === 0 ? 6 : jsGetDay - 1;
}

export function hasDay(mask: number, dayIndex: number): boolean {
  return (mask & (1 << dayIndex)) !== 0;
}

export function toggleDay(mask: number, dayIndex: number): number {
  return mask ^ (1 << dayIndex);
}

/**
 * Core minute-of-day comparison supporting both same-day and overnight ranges.
 */
export function isBlockedNow(start: number, end: number, now: number): boolean {
  if (start <= end) {
    return now >= start && now < end; // same day, e.g. 08:00 to 12:00
  }
  return now >= start || now < end; // crosses midnight, e.g. 21:00 to 06:00
}

export interface RuleScheduleLike {
  startMinutes: number;
  endMinutes: number;
  daysBitmask: number;
  isEnabled: boolean;
  temporaryUnlockUntilMs?: number | null;
}

export function isRuleBlockedAt(rule: RuleScheduleLike, now: Date): boolean {
  if (!rule.isEnabled || rule.daysBitmask === 0) {
    return false;
  }
  if (
    rule.temporaryUnlockUntilMs != null &&
    now.getTime() < rule.temporaryUnlockUntilMs
  ) {
    return false;
  }

  const minuteOfDay = now.getHours() * 60 + now.getMinutes();
  const todayIdx = jsDayToMaskIndex(now.getDay());

  if (rule.startMinutes <= rule.endMinutes) {
    return (
      hasDay(rule.daysBitmask, todayIdx) &&
      minuteOfDay >= rule.startMinutes &&
      minuteOfDay < rule.endMinutes
    );
  }

  const yesterdayIdx = (todayIdx + 6) % 7;
  const inEveningPart =
    hasDay(rule.daysBitmask, todayIdx) && minuteOfDay >= rule.startMinutes;
  const inMorningPart =
    hasDay(rule.daysBitmask, yesterdayIdx) && minuteOfDay < rule.endMinutes;
  return inEveningPart || inMorningPart;
}

export function formatMinutes(minutes: number): string {
  const clamped = Math.max(0, Math.min(1439, minutes));
  const hour24 = Math.floor(clamped / 60);
  const min = clamped % 60;
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const minStr = min.toString().padStart(2, '0');
  return `${hour12}:${minStr} ${period}`;
}

export function formatDaysSummary(mask: number): string {
  if (mask === ALL_DAYS_MASK) {
    return 'Every day';
  }
  if (mask === 0b0011111) {
    return 'Mon–Fri';
  }
  if (mask === 0b1100000) {
    return 'Sat–Sun';
  }
  const active = DAY_LABELS.filter((_, idx) => hasDay(mask, idx));
  return active.length > 0 ? active.join(', ') : 'No days';
}

export function getMinutesUntilRelease(
  rule: RuleScheduleLike,
  now: Date,
): number | null {
  if (!isRuleBlockedAt(rule, now)) {
    return null;
  }
  const nowMin = now.getHours() * 60 + now.getMinutes();
  if (rule.startMinutes <= rule.endMinutes) {
    return Math.max(0, rule.endMinutes - nowMin);
  }
  if (nowMin >= rule.startMinutes) {
    return 1440 - nowMin + rule.endMinutes;
  }
  return Math.max(0, rule.endMinutes - nowMin);
}

export function getMinutesUntilNextStart(
  rule: RuleScheduleLike,
  now: Date,
): number | null {
  if (!rule.isEnabled || rule.daysBitmask === 0) {
    return null;
  }
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const todayIdx = jsDayToMaskIndex(now.getDay());

  for (let offset = 0; offset < 7; offset += 1) {
    const dayIdx = (todayIdx + offset) % 7;
    if (!hasDay(rule.daysBitmask, dayIdx)) {
      continue;
    }
    if (offset === 0) {
      if (rule.startMinutes > nowMin) {
        return rule.startMinutes - nowMin;
      }
      continue;
    }
    return offset * 1440 - nowMin + rule.startMinutes;
  }
  return null;
}

export function formatDurationCompact(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  if (safe < 60) {
    return `${safe}m`;
  }
  const hours = Math.floor(safe / 60);
  const mins = safe % 60;
  if (mins === 0) {
    return `${hours}h`;
  }
  if (hours >= 6) {
    return `${hours}h`;
  }
  return `${hours}h ${mins}m`;
}

