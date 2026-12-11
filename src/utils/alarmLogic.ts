import type { AlarmItem } from './types';

export const DAY_LABELS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export const DEFAULT_ALARMS: AlarmItem[] = [
  {
    id: 'alarm-morning',
    hour: 7,
    minute: 0,
    label: 'Morning routine',
    enabled: true,
    repeatDays: [1, 2, 3, 4, 5],
    tone: 'dawn',
    snoozedUntilMs: null,
  },
  {
    id: 'alarm-winddown',
    hour: 22,
    minute: 30,
    label: 'Wind down',
    enabled: false,
    repeatDays: [0, 1, 2, 3, 4, 5, 6],
    tone: 'chime',
    snoozedUntilMs: null,
  },
];

export function validateAlarmTime(hour: number, minute: number): string | null {
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
    return 'Hour must be between 0 and 23.';
  }
  if (!Number.isInteger(minute) || minute < 0 || minute > 59) {
    return 'Minute must be between 0 and 59.';
  }
  return null;
}

export function formatRepeatDays(repeatDays: number[]): string {
  const unique = Array.from(new Set(repeatDays))
    .filter((d) => d >= 0 && d <= 6)
    .sort((a, b) => a - b);

  if (unique.length === 0) return 'Once';
  if (unique.length === 7) return 'Every day';
  if (unique.length === 5 && unique.every((d, i) => d === i + 1)) return 'Weekdays';
  if (unique.length === 2 && unique[0] === 0 && unique[1] === 6) return 'Weekends';
  return unique.map((d) => DAY_LABELS_SHORT[d]).join(' · ');
}

export function getNextAlarmOccurrence(alarm: AlarmItem, now: Date): Date | null {
  if (!alarm.enabled) return null;

  if (alarm.snoozedUntilMs && alarm.snoozedUntilMs > now.getTime()) {
    return new Date(alarm.snoozedUntilMs);
  }

  for (let dayOffset = 0; dayOffset <= 7; dayOffset++) {
    const candidate = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + dayOffset,
      alarm.hour,
      alarm.minute,
      0,
      0,
    );

    if (candidate.getTime() <= now.getTime()) {
      continue;
    }

    if (alarm.repeatDays.length === 0 || alarm.repeatDays.includes(candidate.getDay())) {
      return candidate;
    }
  }

  return null;
}

export function findSoonestAlarm(
  alarms: AlarmItem[],
  now: Date,
): { alarm: AlarmItem; nextTime: Date } | null {
  let soonest: { alarm: AlarmItem; nextTime: Date } | null = null;

  for (const alarm of alarms) {
    const nextTime = getNextAlarmOccurrence(alarm, now);
    if (!nextTime) continue;
    if (!soonest || nextTime.getTime() < soonest.nextTime.getTime()) {
      soonest = { alarm, nextTime };
    }
  }

  return soonest;
}

export function formatAlarmCountdown(target: Date, now: Date): string {
  const diffMs = Math.max(0, target.getTime() - now.getTime());
  const totalMinutes = Math.ceil(diffMs / 60_000);

  if (totalMinutes < 1) return 'less than a minute';
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;

  const segments: string[] = [];
  if (days > 0) segments.push(`${days} d`);
  if (hours > 0) segments.push(`${hours} hr`);
  if (minutes > 0 || segments.length === 0) segments.push(`${minutes} min`);
  return segments.join(' ');
}

export function shouldAlarmTriggerAt(
  alarm: AlarmItem,
  now: Date,
  lastTriggeredKey: string | null,
): string | null {
  if (!alarm.enabled) return null;

  if (alarm.snoozedUntilMs && now.getTime() >= alarm.snoozedUntilMs) {
    const snoozeKey = `${alarm.id}:snooze:${alarm.snoozedUntilMs}`;
    return snoozeKey === lastTriggeredKey ? null : snoozeKey;
  }

  const day = now.getDay();
  const matchesDay = alarm.repeatDays.length === 0 || alarm.repeatDays.includes(day);
  if (!matchesDay) return null;

  if (now.getHours() === alarm.hour && now.getMinutes() === alarm.minute && now.getSeconds() === 0) {
    const key = `${alarm.id}:${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${alarm.hour}:${alarm.minute}`;
    return key === lastTriggeredKey ? null : key;
  }

  return null;
}

export function computeSnoozeTimestamp(nowMs: number, snoozeMinutes = 9): number {
  return nowMs + snoozeMinutes * 60_000;
}
