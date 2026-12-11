import type { StopwatchLap } from './types';

export interface LapExtremes {
  fastestLapNumber: number | null;
  slowestLapNumber: number | null;
  averageLapMs: number;
}

export function recordStopwatchLap(
  currentElapsedMs: number,
  existingLaps: StopwatchLap[],
): StopwatchLap[] {
  const previousTotal = existingLaps.length > 0 ? existingLaps[0].totalMs : 0;
  const lapMs = Math.max(0, currentElapsedMs - previousTotal);
  const nextLap: StopwatchLap = {
    lapNumber: existingLaps.length + 1,
    lapMs,
    totalMs: currentElapsedMs,
  };
  return [nextLap, ...existingLaps];
}

export function analyzeStopwatchLaps(laps: StopwatchLap[]): LapExtremes {
  if (laps.length === 0) {
    return {
      fastestLapNumber: null,
      slowestLapNumber: null,
      averageLapMs: 0,
    };
  }

  const totalLapDuration = laps.reduce((acc, lap) => acc + lap.lapMs, 0);
  const averageLapMs = Math.round(totalLapDuration / laps.length);

  if (laps.length < 2) {
    return {
      fastestLapNumber: null,
      slowestLapNumber: null,
      averageLapMs,
    };
  }

  let fastest = laps[0];
  let slowest = laps[0];

  for (const lap of laps) {
    if (lap.lapMs < fastest.lapMs) fastest = lap;
    if (lap.lapMs > slowest.lapMs) slowest = lap;
  }

  if (fastest.lapMs === slowest.lapMs) {
    return {
      fastestLapNumber: null,
      slowestLapNumber: null,
      averageLapMs,
    };
  }

  return {
    fastestLapNumber: fastest.lapNumber,
    slowestLapNumber: slowest.lapNumber,
    averageLapMs,
  };
}
