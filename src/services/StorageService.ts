import { DEFAULT_ALARMS } from '../utils/alarmLogic';
import { DEFAULT_TIMERS } from '../utils/timerLogic';
import { DEFAULT_SETTINGS, type AlarmItem, type ClockSettings, type TimerItem } from '../utils/types';
import { DEFAULT_WORLD_CITY_IDS } from '../utils/worldClock';

const KEYS = {
  worldCities: 'meridian.worldCities.v1',
  alarms: 'meridian.alarms.v1',
  timers: 'meridian.timers.v1',
  settings: 'meridian.settings.v1',
} as const;

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in restricted browsing contexts.
  }
}

export const StorageService = {
  loadWorldCityIds(): string[] {
    const loaded = readJson<string[]>(KEYS.worldCities, DEFAULT_WORLD_CITY_IDS);
    return Array.isArray(loaded) ? loaded : DEFAULT_WORLD_CITY_IDS;
  },
  saveWorldCityIds(ids: string[]): void {
    writeJson(KEYS.worldCities, ids);
  },

  loadAlarms(): AlarmItem[] {
    const loaded = readJson<AlarmItem[]>(KEYS.alarms, DEFAULT_ALARMS);
    return Array.isArray(loaded) ? loaded : DEFAULT_ALARMS;
  },
  saveAlarms(alarms: AlarmItem[]): void {
    writeJson(KEYS.alarms, alarms);
  },

  loadTimers(): TimerItem[] {
    const loaded = readJson<TimerItem[]>(KEYS.timers, DEFAULT_TIMERS);
    if (!Array.isArray(loaded)) return DEFAULT_TIMERS;
    // Pause persisted running timers cleanly on reload so elapsed drift never surprises the user.
    return loaded.map((t) => ({ ...t, running: false, lastTickMs: null }));
  },
  saveTimers(timers: TimerItem[]): void {
    writeJson(KEYS.timers, timers);
  },

  loadSettings(): ClockSettings {
    const loaded = readJson<Partial<ClockSettings>>(KEYS.settings, DEFAULT_SETTINGS);
    return { ...DEFAULT_SETTINGS, ...loaded };
  },
  saveSettings(settings: ClockSettings): void {
    writeJson(KEYS.settings, settings);
  },
};
