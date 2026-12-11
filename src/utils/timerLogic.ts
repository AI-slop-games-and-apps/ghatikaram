import type { TimerItem } from './types';

export interface TimerPreset {
  id: string;
  label: string;
  durationMs: number;
}

export const TIMER_PRESETS: TimerPreset[] = [
  { id: 'preset-1m', label: '1 min', durationMs: 60_000 },
  { id: 'preset-5m', label: '5 min', durationMs: 300_000 },
  { id: 'preset-10m', label: '10 min', durationMs: 600_000 },
  { id: 'preset-25m', label: '25 min Focus', durationMs: 1_500_000 },
];

export const DEFAULT_TIMERS: TimerItem[] = [
  {
    id: 'timer-focus',
    label: 'Deep Focus',
    totalMs: 1_500_000,
    remainingMs: 1_500_000,
    running: false,
    finished: false,
    lastTickMs: null,
  },
];

export function createTimer(label: string, durationMs: number, id?: string): TimerItem {
  const safeDuration = Math.max(1000, Math.floor(durationMs));
  return {
    id: id || `timer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    label: label.trim() || 'Timer',
    totalMs: safeDuration,
    remainingMs: safeDuration,
    running: false,
    finished: false,
    lastTickMs: null,
  };
}

export function toggleTimer(timer: TimerItem, nowMs: number): TimerItem {
  if (timer.finished) {
    return {
      ...timer,
      remainingMs: timer.totalMs,
      running: true,
      finished: false,
      lastTickMs: nowMs,
    };
  }
  if (timer.running) {
    const elapsed = timer.lastTickMs !== null ? Math.max(0, nowMs - timer.lastTickMs) : 0;
    const remaining = Math.max(0, timer.remainingMs - elapsed);
    return {
      ...timer,
      remainingMs: remaining,
      running: false,
      finished: remaining === 0,
      lastTickMs: null,
    };
  }
  return {
    ...timer,
    running: true,
    finished: false,
    lastTickMs: nowMs,
  };
}

export function resetTimer(timer: TimerItem): TimerItem {
  return {
    ...timer,
    remainingMs: timer.totalMs,
    running: false,
    finished: false,
    lastTickMs: null,
  };
}

export function addMinuteToTimer(timer: TimerItem): TimerItem {
  const extra = 60_000;
  return {
    ...timer,
    totalMs: Math.max(timer.totalMs, timer.remainingMs + extra),
    remainingMs: timer.remainingMs + extra,
    finished: false,
  };
}

export function tickTimers(
  timers: TimerItem[],
  nowMs: number,
): { timers: TimerItem[]; newlyFinished: TimerItem[] } {
  const newlyFinished: TimerItem[] = [];

  const nextTimers = timers.map((timer) => {
    if (!timer.running || timer.finished) return timer;
    const prevTick = timer.lastTickMs ?? nowMs;
    const delta = Math.max(0, nowMs - prevTick);
    const remaining = Math.max(0, timer.remainingMs - delta);

    if (remaining === 0) {
      const doneTimer: TimerItem = {
        ...timer,
        remainingMs: 0,
        running: false,
        finished: true,
        lastTickMs: null,
      };
      newlyFinished.push(doneTimer);
      return doneTimer;
    }

    return {
      ...timer,
      remainingMs: remaining,
      lastTickMs: nowMs,
    };
  });

  return { timers: nextTimers, newlyFinished };
}

export function getTimerProgressRatio(timer: TimerItem): number {
  if (timer.totalMs <= 0) return 0;
  return Math.max(0, Math.min(1, timer.remainingMs / timer.totalMs));
}
