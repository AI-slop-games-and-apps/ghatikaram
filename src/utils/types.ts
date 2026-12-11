export type NavTab = 'clock' | 'alarm' | 'timer' | 'stopwatch';

export type ThemeMode = 'light' | 'dark' | 'system';

export type ColorSeedId = 'deep-teal' | 'slate-indigo' | 'pine-sage' | 'nordic-cobalt';

export type ChimeTone = 'dawn' | 'pulse' | 'chime';

export interface WorldCity {
  id: string;
  city: string;
  country: string;
  timeZone: string;
}

export interface AlarmItem {
  id: string;
  hour: number; // 0-23
  minute: number; // 0-59
  label: string;
  enabled: boolean;
  repeatDays: number[]; // 0 = Sun, 1 = Mon, ... 6 = Sat
  tone: ChimeTone;
  snoozedUntilMs?: number | null;
}

export interface TimerItem {
  id: string;
  label: string;
  totalMs: number;
  remainingMs: number;
  running: boolean;
  finished: boolean;
  lastTickMs: number | null;
}

export interface StopwatchLap {
  lapNumber: number;
  lapMs: number;
  totalMs: number;
}

export interface ClockSettings {
  theme: ThemeMode;
  colorSeed: ColorSeedId;
  use24Hour: boolean;
  showSeconds: boolean;
  showAnalogDial: boolean;
  defaultTone: ChimeTone;
}

export interface ActiveRingEvent {
  kind: 'alarm' | 'timer';
  sourceId: string;
  title: string;
  subtitle: string;
  tone: ChimeTone;
}

export const DEFAULT_SETTINGS: ClockSettings = {
  theme: 'light',
  colorSeed: 'deep-teal',
  use24Hour: false,
  showSeconds: true,
  showAnalogDial: true,
  defaultTone: 'dawn',
};
