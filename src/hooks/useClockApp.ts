import { useCallback, useEffect, useRef, useState } from 'react';
import { AudioService } from '../services/AudioService';
import { StorageService } from '../services/StorageService';
import { computeSnoozeTimestamp, shouldAlarmTriggerAt } from '../utils/alarmLogic';
import { recordStopwatchLap } from '../utils/stopwatchLogic';
import { getSeedTokens } from '../utils/themeSeeds';
import {
  addMinuteToTimer,
  createTimer,
  resetTimer,
  tickTimers,
  toggleTimer,
} from '../utils/timerLogic';
import type {
  ActiveRingEvent,
  AlarmItem,
  ChimeTone,
  ClockSettings,
  NavTab,
  StopwatchLap,
  TimerItem,
} from '../utils/types';

export function useClockApp() {
  const [activeTab, setActiveTab] = useState<NavTab>('clock');
  const [showSettings, setShowSettings] = useState(false);

  const [now, setNow] = useState<Date>(() => new Date());
  const [worldCityIds, setWorldCityIds] = useState<string[]>(() => StorageService.loadWorldCityIds());
  const [alarms, setAlarms] = useState<AlarmItem[]>(() => StorageService.loadAlarms());
  const [timers, setTimers] = useState<TimerItem[]>(() => StorageService.loadTimers());
  const [settings, setSettings] = useState<ClockSettings>(() => StorageService.loadSettings());

  // Stopwatch monotonic state
  const [stopwatchRunning, setStopwatchRunning] = useState(false);
  const [stopwatchElapsedMs, setStopwatchElapsedMs] = useState(0);
  const [stopwatchLaps, setStopwatchLaps] = useState<StopwatchLap[]>([]);
  const swAccumulatedRef = useRef(0);
  const swStartedAtRef = useRef<number | null>(null);

  // Ringing overlay & audio status
  const [ringEvent, setRingEvent] = useState<ActiveRingEvent | null>(null);
  const [audioWarning, setAudioWarning] = useState<string | null>(null);
  const lastTriggeredAlarmsRef = useRef<Record<string, string>>({});

  // Sync theme mode and Material 3 color seed with document root
  useEffect(() => {
    const root = document.documentElement;
    const applyTheme = () => {
      const prefersDark =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
      const isDark =
        settings.theme === 'dark' || (settings.theme === 'system' && prefersDark);
      root.classList.toggle('dark', isDark);

      const tokens = getSeedTokens(settings.colorSeed, isDark);
      for (const [prop, val] of Object.entries(tokens)) {
        root.style.setProperty(prop, val);
      }
    };

    applyTheme();
    if (settings.theme !== 'system') return;

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    media.addEventListener('change', applyTheme);
    return () => media.removeEventListener('change', applyTheme);
  }, [settings.theme, settings.colorSeed]);

  // Persist domain state
  useEffect(() => {
    StorageService.saveWorldCityIds(worldCityIds);
  }, [worldCityIds]);

  useEffect(() => {
    StorageService.saveAlarms(alarms);
  }, [alarms]);

  useEffect(() => {
    StorageService.saveTimers(timers);
  }, [timers]);

  useEffect(() => {
    StorageService.saveSettings(settings);
  }, [settings]);

  const triggerRing = useCallback(async (event: ActiveRingEvent) => {
    setRingEvent(event);
    const result = await AudioService.startRingLoop(event.tone);
    setAudioWarning(result.ok ? null : result.error ?? null);
  }, []);

  // Main clock + alarm check + timer tick heartbeat (200ms keeps hands & countdowns crisp without excessive CPU)
  useEffect(() => {
    const interval = window.setInterval(() => {
      const current = new Date();
      setNow(current);

      // Tick active timers
      const nowMs = Date.now();
      setTimers((prev) => {
        const hasRunning = prev.some((t) => t.running);
        if (!hasRunning) return prev;
        const { timers: next, newlyFinished } = tickTimers(prev, nowMs);
        if (newlyFinished.length > 0) {
          const first = newlyFinished[0];
          void triggerRing({
            kind: 'timer',
            sourceId: first.id,
            title: first.label,
            subtitle: 'Timer complete',
            tone: settings.defaultTone,
          });
        }
        return next;
      });
    }, 200);

    return () => window.clearInterval(interval);
  }, [settings.defaultTone, triggerRing]);

  // Evaluate alarms each time `now` ticks into a new second
  useEffect(() => {
    for (const alarm of alarms) {
      const prevKey = lastTriggeredAlarmsRef.current[alarm.id] ?? null;
      const key = shouldAlarmTriggerAt(alarm, now, prevKey);
      if (key) {
        lastTriggeredAlarmsRef.current[alarm.id] = key;
        if (alarm.repeatDays.length === 0 || alarm.snoozedUntilMs) {
          setAlarms((prev) =>
            prev.map((a) =>
              a.id === alarm.id
                ? {
                    ...a,
                    snoozedUntilMs: null,
                    enabled: a.repeatDays.length === 0 ? false : a.enabled,
                  }
                : a,
            ),
          );
        }
        void triggerRing({
          kind: 'alarm',
          sourceId: alarm.id,
          title: alarm.label || 'Alarm',
          subtitle: `${String(alarm.hour).padStart(2, '0')}:${String(alarm.minute).padStart(2, '0')}`,
          tone: alarm.tone,
        });
        break;
      }
    }
  }, [alarms, now, triggerRing]);

  // Stopwatch high-precision update loop
  useEffect(() => {
    if (!stopwatchRunning) return;
    let rafId = 0;
    const step = () => {
      if (swStartedAtRef.current !== null) {
        setStopwatchElapsedMs(swAccumulatedRef.current + (performance.now() - swStartedAtRef.current));
      }
      rafId = window.requestAnimationFrame(step);
    };
    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [stopwatchRunning]);

  // World city actions
  const addWorldCity = useCallback((cityId: string) => {
    setWorldCityIds((prev) => (prev.includes(cityId) ? prev : [...prev, cityId]));
  }, []);

  const removeWorldCity = useCallback((cityId: string) => {
    setWorldCityIds((prev) => prev.filter((id) => id !== cityId));
  }, []);

  // Alarm actions
  const saveAlarm = useCallback(
    (draft: Omit<AlarmItem, 'id' | 'enabled' | 'snoozedUntilMs'> & { id?: string }) => {
      void AudioService.unlock();
      if (draft.id) {
        setAlarms((prev) =>
          prev.map((a) =>
            a.id === draft.id
              ? {
                  ...a,
                  hour: draft.hour,
                  minute: draft.minute,
                  label: draft.label.trim() || 'Alarm',
                  repeatDays: draft.repeatDays,
                  tone: draft.tone,
                  enabled: true,
                  snoozedUntilMs: null,
                }
              : a,
          ),
        );
      } else {
        const created: AlarmItem = {
          id: `alarm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          hour: draft.hour,
          minute: draft.minute,
          label: draft.label.trim() || 'Alarm',
          enabled: true,
          repeatDays: draft.repeatDays,
          tone: draft.tone,
          snoozedUntilMs: null,
        };
        setAlarms((prev) => [...prev, created].sort((a, b) => a.hour * 60 + a.minute - (b.hour * 60 + b.minute)));
      }
    },
    [],
  );

  const toggleAlarmEnabled = useCallback((id: string) => {
    void AudioService.unlock();
    setAlarms((prev) =>
      prev.map((a) =>
        a.id === id ? { ...a, enabled: !a.enabled, snoozedUntilMs: null } : a,
      ),
    );
  }, []);

  const deleteAlarm = useCallback((id: string) => {
    setAlarms((prev) => prev.filter((a) => a.id !== id));
  }, []);

  const testAlarmRing = useCallback(
    (alarm: AlarmItem) => {
      void triggerRing({
        kind: 'alarm',
        sourceId: alarm.id,
        title: alarm.label || 'Alarm',
        subtitle: 'Alarm preview',
        tone: alarm.tone,
      });
    },
    [triggerRing],
  );

  // Timer actions
  const addTimer = useCallback((label: string, durationMs: number, autoStart = false) => {
    void AudioService.unlock();
    const created = createTimer(label, durationMs);
    const ready = autoStart ? toggleTimer(created, Date.now()) : created;
    setTimers((prev) => [ready, ...prev]);
  }, []);

  const toggleTimerById = useCallback((id: string) => {
    void AudioService.unlock();
    const nowMs = Date.now();
    setTimers((prev) => prev.map((t) => (t.id === id ? toggleTimer(t, nowMs) : t)));
  }, []);

  const resetTimerById = useCallback((id: string) => {
    setTimers((prev) => prev.map((t) => (t.id === id ? resetTimer(t) : t)));
  }, []);

  const addMinuteById = useCallback((id: string) => {
    setTimers((prev) => prev.map((t) => (t.id === id ? addMinuteToTimer(t) : t)));
  }, []);

  const deleteTimerById = useCallback((id: string) => {
    setTimers((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Stopwatch actions
  const toggleStopwatch = useCallback(() => {
    if (stopwatchRunning) {
      if (swStartedAtRef.current !== null) {
        const total = swAccumulatedRef.current + (performance.now() - swStartedAtRef.current);
        swAccumulatedRef.current = total;
        setStopwatchElapsedMs(total);
      }
      swStartedAtRef.current = null;
      setStopwatchRunning(false);
    } else {
      swStartedAtRef.current = performance.now();
      setStopwatchRunning(true);
    }
  }, [stopwatchRunning]);

  const lapStopwatch = useCallback(() => {
    if (!stopwatchRunning && stopwatchElapsedMs === 0) return;
    const currentTotal =
      stopwatchRunning && swStartedAtRef.current !== null
        ? swAccumulatedRef.current + (performance.now() - swStartedAtRef.current)
        : swAccumulatedRef.current;
    setStopwatchElapsedMs(currentTotal);
    setStopwatchLaps((prev) => recordStopwatchLap(currentTotal, prev));
  }, [stopwatchRunning, stopwatchElapsedMs]);

  const resetStopwatch = useCallback(() => {
    swStartedAtRef.current = null;
    swAccumulatedRef.current = 0;
    setStopwatchRunning(false);
    setStopwatchElapsedMs(0);
    setStopwatchLaps([]);
  }, []);

  // Ringing overlay actions
  const dismissRing = useCallback(() => {
    AudioService.stopRing();
    setRingEvent(null);
    setAudioWarning(null);
  }, []);

  const snoozeRing = useCallback(() => {
    if (ringEvent?.kind === 'alarm') {
      const snoozeUntil = computeSnoozeTimestamp(Date.now(), 9);
      setAlarms((prev) =>
        prev.map((a) =>
          a.id === ringEvent.sourceId
            ? { ...a, enabled: true, snoozedUntilMs: snoozeUntil }
            : a,
        ),
      );
    }
    AudioService.stopRing();
    setRingEvent(null);
    setAudioWarning(null);
  }, [ringEvent]);

  const retryRingAudio = useCallback(async () => {
    if (!ringEvent) return;
    const res = await AudioService.startRingLoop(ringEvent.tone);
    setAudioWarning(res.ok ? null : res.error ?? null);
  }, [ringEvent]);

  // Settings actions
  const updateSettings = useCallback((patch: Partial<ClockSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const previewTone = useCallback(async (tone: ChimeTone) => {
    const res = await AudioService.playToneOnce(tone);
    setAudioWarning(res.ok ? null : res.error ?? null);
    return res;
  }, []);

  return {
    activeTab,
    setActiveTab,
    showSettings,
    setShowSettings,
    now,
    worldCityIds,
    addWorldCity,
    removeWorldCity,
    alarms,
    saveAlarm,
    toggleAlarmEnabled,
    deleteAlarm,
    testAlarmRing,
    timers,
    addTimer,
    toggleTimerById,
    resetTimerById,
    addMinuteById,
    deleteTimerById,
    stopwatchRunning,
    stopwatchElapsedMs,
    stopwatchLaps,
    toggleStopwatch,
    lapStopwatch,
    resetStopwatch,
    settings,
    updateSettings,
    previewTone,
    ringEvent,
    audioWarning,
    dismissRing,
    snoozeRing,
    retryRingAudio,
  };
}
