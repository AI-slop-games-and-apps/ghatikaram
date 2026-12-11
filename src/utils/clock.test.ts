import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatTimeParts,
  formatHourMinute,
  getAnalogHandAngles,
  formatCountdown,
  formatStopwatch,
  parseDurationToMs,
} from './timeFormat';
import { getCityTimeInfo, filterCities, WORLD_CITY_DIRECTORY } from './worldClock';
import {
  formatRepeatDays,
  getNextAlarmOccurrence,
  findSoonestAlarm,
  formatAlarmCountdown,
  shouldAlarmTriggerAt,
  validateAlarmTime,
  computeSnoozeTimestamp,
} from './alarmLogic';
import {
  createTimer,
  toggleTimer,
  resetTimer,
  addMinuteToTimer,
  tickTimers,
  getTimerProgressRatio,
} from './timerLogic';
import { recordStopwatchLap, analyzeStopwatchLaps } from './stopwatchLogic';
import type { AlarmItem } from './types';

test('formatTimeParts handles 12-hour and 24-hour formats accurately', () => {
  const midnight = new Date(2026, 4, 15, 0, 5, 9);
  assert.deepEqual(formatTimeParts(midnight, false), {
    hours: '12',
    minutes: '05',
    seconds: '09',
    period: 'AM',
  });
  assert.deepEqual(formatTimeParts(midnight, true), {
    hours: '00',
    minutes: '05',
    seconds: '09',
    period: '',
  });

  const afternoon = new Date(2026, 4, 15, 15, 42, 7);
  assert.deepEqual(formatTimeParts(afternoon, false), {
    hours: '3',
    minutes: '42',
    seconds: '07',
    period: 'PM',
  });
  assert.deepEqual(formatHourMinute(15, 42, true), { time: '15:42', period: '' });
  assert.deepEqual(formatHourMinute(0, 0, false), { time: '12:00', period: 'AM' });
});

test('getAnalogHandAngles calculates exact dial angles at 3:30:00', () => {
  const d = new Date(2026, 4, 15, 3, 30, 0, 0);
  const angles = getAnalogHandAngles(d);
  assert.equal(angles.hourDeg, 105);
  assert.equal(angles.minuteDeg, 180);
  assert.equal(angles.secondDeg, 0);
});

test('formatCountdown and formatStopwatch format durations cleanly', () => {
  assert.equal(formatCountdown(0), '00:00');
  assert.equal(formatCountdown(61_000), '01:01');
  assert.equal(formatCountdown(3_661_000), '01:01:01');

  assert.deepEqual(formatStopwatch(0), { main: '00:00', centiseconds: '00' });
  assert.deepEqual(formatStopwatch(65_430), { main: '01:05', centiseconds: '43' });
  assert.deepEqual(formatStopwatch(3_665_090), { main: '01:01:05', centiseconds: '09' });
  assert.equal(parseDurationToMs(1, 2, 3), 3_723_000);
});

test('worldClock computes DST-aware timezone offset and day relation', () => {
  const tokyo = WORLD_CITY_DIRECTORY.find((c) => c.id === 'tokyo')!;
  const utcReference = new Date(Date.UTC(2026, 0, 15, 18, 30, 0)); // 18:30 UTC -> 03:30 next day in Tokyo (UTC+9)
  const info = getCityTimeInfo(tokyo, utcReference, true, 'UTC');

  assert.equal(info.timeString, '03:30');
  assert.equal(info.dayRelation, 'Tomorrow');
  assert.equal(info.offsetDiffLabel, '+9 hr');
  assert.equal(info.isDaytime, false);

  const filtered = filterCities('paris', ['london']);
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].id, 'paris');
});

test('alarmLogic schedules next occurrence, validates inputs, and formats repeats', () => {
  assert.equal(validateAlarmTime(23, 59), null);
  assert.notEqual(validateAlarmTime(24, 0), null);
  assert.notEqual(validateAlarmTime(12, 60), null);

  assert.equal(formatRepeatDays([]), 'Once');
  assert.equal(formatRepeatDays([0, 1, 2, 3, 4, 5, 6]), 'Every day');
  assert.equal(formatRepeatDays([1, 2, 3, 4, 5]), 'Weekdays');
  assert.equal(formatRepeatDays([0, 6]), 'Weekends');
  assert.equal(formatRepeatDays([1, 3, 5]), 'Mon · Wed · Fri');

  const now = new Date(2026, 4, 15, 8, 0, 0); // Friday 08:00
  const alarm: AlarmItem = {
    id: 'a1',
    hour: 7,
    minute: 30,
    label: 'Work',
    enabled: true,
    repeatDays: [1, 2, 3, 4, 5],
    tone: 'dawn',
  };

  const next = getNextAlarmOccurrence(alarm, now);
  assert.ok(next);
  // Friday 07:30 has passed, Sat/Sun skipped -> Monday May 18 07:30
  assert.equal(next.getDay(), 1);
  assert.equal(next.getHours(), 7);
  assert.equal(next.getMinutes(), 30);

  const countdown = formatAlarmCountdown(new Date(now.getTime() + 95 * 60_000), now);
  assert.equal(countdown, '1 hr 35 min');

  const soonest = findSoonestAlarm([alarm], now);
  assert.equal(soonest?.alarm.id, 'a1');

  const exactTriggerTime = new Date(2026, 4, 18, 7, 30, 0);
  const triggerKey = shouldAlarmTriggerAt(alarm, exactTriggerTime, null);
  assert.ok(triggerKey);
  assert.equal(shouldAlarmTriggerAt(alarm, exactTriggerTime, triggerKey), null);

  const snoozeMs = computeSnoozeTimestamp(now.getTime(), 9);
  assert.equal(snoozeMs - now.getTime(), 9 * 60_000);
});

test('timerLogic runs, pauses, extends, resets, and finishes cleanly', () => {
  const t0 = createTimer('Tea', 10_000, 't-tea');
  assert.equal(getTimerProgressRatio(t0), 1);

  const started = toggleTimer(t0, 1000);
  assert.equal(started.running, true);

  const mid = tickTimers([started], 6000);
  assert.equal(mid.newlyFinished.length, 0);
  assert.equal(mid.timers[0].remainingMs, 5000);
  assert.equal(getTimerProgressRatio(mid.timers[0]), 0.5);

  const extended = addMinuteToTimer(mid.timers[0]);
  assert.equal(extended.remainingMs, 65_000);

  const done = tickTimers([mid.timers[0]], 11_000);
  assert.equal(done.newlyFinished.length, 1);
  assert.equal(done.timers[0].finished, true);
  assert.equal(done.timers[0].running, false);

  const reset = resetTimer(done.timers[0]);
  assert.equal(reset.remainingMs, 10_000);
  assert.equal(reset.finished, false);
});

test('stopwatchLogic computes lap splits and identifies fastest/slowest laps', () => {
  let laps = recordStopwatchLap(12_000, []);
  laps = recordStopwatchLap(20_000, laps); // 8s lap (fastest)
  laps = recordStopwatchLap(35_000, laps); // 15s lap (slowest)

  assert.equal(laps.length, 3);
  assert.equal(laps[0].lapNumber, 3);
  assert.equal(laps[0].lapMs, 15_000);
  assert.equal(laps[1].lapMs, 8_000);

  const analysis = analyzeStopwatchLaps(laps);
  assert.equal(analysis.fastestLapNumber, 2);
  assert.equal(analysis.slowestLapNumber, 3);
  assert.equal(analysis.averageLapMs, Math.round((12_000 + 8_000 + 15_000) / 3));
});

test('themeSeeds provides valid Material 3 light and dark tokens for all 4 seeds', async () => {
  const { MATERIAL3_COLOR_SEEDS, getSeedTokens } = await import('./themeSeeds');
  assert.equal(MATERIAL3_COLOR_SEEDS.length, 4);

  for (const seed of MATERIAL3_COLOR_SEEDS) {
    const light = getSeedTokens(seed.id, false);
    const dark = getSeedTokens(seed.id, true);
    assert.ok(light['--m3-primary'].startsWith('#'));
    assert.ok(dark['--m3-primary'].startsWith('#'));
    assert.notEqual(light['--m3-surface'], dark['--m3-surface']);
  }
});
