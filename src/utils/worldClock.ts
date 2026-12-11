import type { WorldCity } from './types';

export const WORLD_CITY_DIRECTORY: WorldCity[] = [
  { id: 'new-york', city: 'New York', country: 'United States', timeZone: 'America/New_York' },
  { id: 'los-angeles', city: 'Los Angeles', country: 'United States', timeZone: 'America/Los_Angeles' },
  { id: 'chicago', city: 'Chicago', country: 'United States', timeZone: 'America/Chicago' },
  { id: 'toronto', city: 'Toronto', country: 'Canada', timeZone: 'America/Toronto' },
  { id: 'mexico-city', city: 'Mexico City', country: 'Mexico', timeZone: 'America/Mexico_City' },
  { id: 'sao-paulo', city: 'São Paulo', country: 'Brazil', timeZone: 'America/Sao_Paulo' },
  { id: 'buenos-aires', city: 'Buenos Aires', country: 'Argentina', timeZone: 'America/Argentina/Buenos_Aires' },
  { id: 'london', city: 'London', country: 'United Kingdom', timeZone: 'Europe/London' },
  { id: 'dublin', city: 'Dublin', country: 'Ireland', timeZone: 'Europe/Dublin' },
  { id: 'lisbon', city: 'Lisbon', country: 'Portugal', timeZone: 'Europe/Lisbon' },
  { id: 'paris', city: 'Paris', country: 'France', timeZone: 'Europe/Paris' },
  { id: 'berlin', city: 'Berlin', country: 'Germany', timeZone: 'Europe/Berlin' },
  { id: 'zurich', city: 'Zurich', country: 'Switzerland', timeZone: 'Europe/Zurich' },
  { id: 'madrid', city: 'Madrid', country: 'Spain', timeZone: 'Europe/Madrid' },
  { id: 'rome', city: 'Rome', country: 'Italy', timeZone: 'Europe/Rome' },
  { id: 'stockholm', city: 'Stockholm', country: 'Sweden', timeZone: 'Europe/Stockholm' },
  { id: 'athens', city: 'Athens', country: 'Greece', timeZone: 'Europe/Athens' },
  { id: 'istanbul', city: 'Istanbul', country: 'Turkey', timeZone: 'Europe/Istanbul' },
  { id: 'cairo', city: 'Cairo', country: 'Egypt', timeZone: 'Africa/Cairo' },
  { id: 'johannesburg', city: 'Johannesburg', country: 'South Africa', timeZone: 'Africa/Johannesburg' },
  { id: 'lagos', city: 'Lagos', country: 'Nigeria', timeZone: 'Africa/Lagos' },
  { id: 'dubai', city: 'Dubai', country: 'United Arab Emirates', timeZone: 'Asia/Dubai' },
  { id: 'mumbai', city: 'Mumbai', country: 'India', timeZone: 'Asia/Kolkata' },
  { id: 'bangkok', city: 'Bangkok', country: 'Thailand', timeZone: 'Asia/Bangkok' },
  { id: 'singapore', city: 'Singapore', country: 'Singapore', timeZone: 'Asia/Singapore' },
  { id: 'hong-kong', city: 'Hong Kong', country: 'China', timeZone: 'Asia/Hong_Kong' },
  { id: 'shanghai', city: 'Shanghai', country: 'China', timeZone: 'Asia/Shanghai' },
  { id: 'seoul', city: 'Seoul', country: 'South Korea', timeZone: 'Asia/Seoul' },
  { id: 'tokyo', city: 'Tokyo', country: 'Japan', timeZone: 'Asia/Tokyo' },
  { id: 'sydney', city: 'Sydney', country: 'Australia', timeZone: 'Australia/Sydney' },
  { id: 'melbourne', city: 'Melbourne', country: 'Australia', timeZone: 'Australia/Melbourne' },
  { id: 'auckland', city: 'Auckland', country: 'New Zealand', timeZone: 'Pacific/Auckland' },
  { id: 'honolulu', city: 'Honolulu', country: 'United States', timeZone: 'Pacific/Honolulu' },
];

export const DEFAULT_WORLD_CITY_IDS = ['london', 'tokyo', 'new-york', 'sydney'];

export interface CityTimeInfo {
  timeString: string;
  period: string;
  dayRelation: 'Today' | 'Tomorrow' | 'Yesterday';
  offsetDiffLabel: string;
  isDaytime: boolean;
  hour24: number;
}

function getZonedDateParts(date: Date, timeZone: string): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
} {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const parts = formatter.formatToParts(date);
  const pick = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return {
    year: pick('year'),
    month: pick('month'),
    day: pick('day'),
    hour: pick('hour') % 24,
    minute: pick('minute'),
  };
}

export function getTimeZoneOffsetMinutes(date: Date, timeZone: string): number {
  const parts = getZonedDateParts(date, timeZone);
  const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, 0);
  const roundedNow = Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
    date.getUTCHours(),
    date.getUTCMinutes(),
    0,
  );
  return Math.round((asUtc - roundedNow) / 60_000);
}

export function getCityTimeInfo(
  city: WorldCity,
  now: Date,
  use24Hour: boolean,
  referenceTimeZone?: string,
): CityTimeInfo {
  const targetParts = getZonedDateParts(now, city.timeZone);
  const localTz = referenceTimeZone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const localParts = getZonedDateParts(now, localTz);

  const targetDayStamp = Date.UTC(targetParts.year, targetParts.month - 1, targetParts.day);
  const localDayStamp = Date.UTC(localParts.year, localParts.month - 1, localParts.day);
  const dayDiff = Math.round((targetDayStamp - localDayStamp) / 86_400_000);

  const dayRelation: 'Today' | 'Tomorrow' | 'Yesterday' =
    dayDiff > 0 ? 'Tomorrow' : dayDiff < 0 ? 'Yesterday' : 'Today';

  const targetOffset = getTimeZoneOffsetMinutes(now, city.timeZone);
  const localOffset = getTimeZoneOffsetMinutes(now, localTz);
  const diffMinutes = targetOffset - localOffset;

  let offsetDiffLabel = 'Same time';
  if (diffMinutes !== 0) {
    const sign = diffMinutes > 0 ? '+' : '-';
    const absMin = Math.abs(diffMinutes);
    const hrs = Math.floor(absMin / 60);
    const mins = absMin % 60;
    offsetDiffLabel = mins === 0 ? `${sign}${hrs} hr` : `${sign}${hrs} hr ${mins}m`;
  }

  const mm = String(targetParts.minute).padStart(2, '0');
  let timeString: string;
  let period = '';

  if (use24Hour) {
    timeString = `${String(targetParts.hour).padStart(2, '0')}:${mm}`;
  } else {
    period = targetParts.hour >= 12 ? 'PM' : 'AM';
    const h12 = targetParts.hour % 12 === 0 ? 12 : targetParts.hour % 12;
    timeString = `${h12}:${mm}`;
  }

  const isDaytime = targetParts.hour >= 6 && targetParts.hour < 19;

  return {
    timeString,
    period,
    dayRelation,
    offsetDiffLabel,
    isDaytime,
    hour24: targetParts.hour,
  };
}

export function filterCities(query: string, excludeIds: string[]): WorldCity[] {
  const trimmed = query.trim().toLowerCase();
  const excluded = new Set(excludeIds);
  return WORLD_CITY_DIRECTORY.filter((city) => {
    if (excluded.has(city.id)) return false;
    if (!trimmed) return true;
    return (
      city.city.toLowerCase().includes(trimmed) ||
      city.country.toLowerCase().includes(trimmed) ||
      city.timeZone.toLowerCase().includes(trimmed)
    );
  });
}
