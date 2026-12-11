import { Flag, Pause, Play, RotateCcw } from 'lucide-react';
import { useMemo } from 'react';
import { analyzeStopwatchLaps } from '../utils/stopwatchLogic';
import { formatStopwatch } from '../utils/timeFormat';
import type { StopwatchLap } from '../utils/types';

interface StopwatchViewProps {
  running: boolean;
  elapsedMs: number;
  laps: StopwatchLap[];
  onToggle: () => void;
  onLap: () => void;
  onReset: () => void;
}

const DIAL_RADIUS = 104;
const DIAL_CIRCUMFERENCE = 2 * Math.PI * DIAL_RADIUS;

export function StopwatchView({
  running,
  elapsedMs,
  laps,
  onToggle,
  onLap,
  onReset,
}: StopwatchViewProps) {
  const formatted = formatStopwatch(elapsedMs);
  const lapStats = useMemo(() => analyzeStopwatchLaps(laps), [laps]);
  const avgFormatted = formatStopwatch(lapStats.averageLapMs);

  // Sweep completes one revolution every 60 seconds
  const secondProgress = (elapsedMs % 60_000) / 60_000;
  const sweepOffset = DIAL_CIRCUMFERENCE * (1 - secondProgress);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
      {/* Primary Chronometer Dial */}
      <section
        aria-label="Stopwatch chronometer"
        className="flex flex-col items-center rounded-3xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-6 py-8 text-center lg:col-span-5 lg:py-10"
      >
        <div className="relative flex h-60 w-60 items-center justify-center sm:h-64 sm:w-64">
          <svg className="h-full w-full -rotate-90" viewBox="0 0 240 240" aria-hidden="true">
            <circle
              cx="120"
              cy="120"
              r={DIAL_RADIUS}
              fill="var(--m3-surface-container-lowest)"
              stroke="var(--m3-outline-variant)"
              strokeWidth="2"
            />
            <circle
              cx="120"
              cy="120"
              r={DIAL_RADIUS}
              fill="none"
              stroke="var(--m3-primary)"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={DIAL_CIRCUMFERENCE}
              strokeDashoffset={sweepOffset}
            />
          </svg>

          <div
            data-testid="stopwatch-readout"
            className="absolute flex items-baseline justify-center"
          >
            <span className="font-mono-tabular text-4xl font-semibold tracking-tight text-[var(--m3-on-surface)] sm:text-5xl">
              {formatted.main}
            </span>
            <span className="font-mono-tabular text-xl font-medium text-[var(--m3-primary)] sm:text-2xl">
              .{formatted.centiseconds}
            </span>
          </div>
        </div>

        {/* Ergonomic Controls */}
        <div className="mt-8 flex w-full max-w-xs items-center justify-center gap-3">
          <button
            type="button"
            onClick={onReset}
            disabled={elapsedMs === 0 && laps.length === 0}
            aria-label="Reset stopwatch"
            className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-lowest)] text-[var(--m3-on-surface)] transition-colors duration-150 hover:bg-[var(--m3-surface-container-high)] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onToggle}
            className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--m3-primary)] px-6 py-2.5 text-sm font-semibold text-[var(--m3-on-primary)] transition-opacity duration-150 hover:opacity-92 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--m3-primary)]"
          >
            {running ? (
              <>
                <Pause className="h-4 w-4" aria-hidden="true" />
                Pause
              </>
            ) : (
              <>
                <Play className="h-4 w-4" aria-hidden="true" />
                {elapsedMs > 0 ? 'Resume' : 'Start'}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onLap}
            disabled={!running && elapsedMs === 0}
            aria-label="Record lap"
            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-lowest)] px-4 py-2 text-sm font-medium text-[var(--m3-on-surface)] transition-colors duration-150 hover:bg-[var(--m3-surface-container-high)] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
          >
            <Flag className="h-4 w-4" aria-hidden="true" />
            Lap
          </button>
        </div>
      </section>

      {/* Lap Split Table */}
      <section aria-label="Recorded laps" className="lg:col-span-7">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--m3-on-surface)]">
              Stopwatch Laps
            </h1>
            <p className="mt-0.5 text-sm text-[var(--m3-on-surface-variant)]">
              {laps.length === 0
                ? 'Press Lap while running to record split intervals'
                : `${laps.length} ${laps.length === 1 ? 'lap' : 'laps'} · Average ${avgFormatted.main}.${avgFormatted.centiseconds}`}
            </p>
          </div>
        </div>

        {laps.length === 0 ? (
          <div className="rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-6 py-14 text-center">
            <p className="text-base font-medium text-[var(--m3-on-surface)]">No laps recorded</p>
            <p className="mt-1 text-sm text-[var(--m3-on-surface-variant)]">
              Start the stopwatch and tap Lap to log split and cumulative times.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-lowest)]">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-xs font-medium text-[var(--m3-on-surface-variant)]">
                  <th scope="col" className="px-4 py-3 sm:px-5">
                    Lap
                  </th>
                  <th scope="col" className="px-4 py-3 text-right sm:px-5">
                    Split
                  </th>
                  <th scope="col" className="px-4 py-3 text-right sm:px-5">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--m3-outline-variant)]/70">
                {laps.map((lap) => {
                  const split = formatStopwatch(lap.lapMs);
                  const total = formatStopwatch(lap.totalMs);
                  const isFastest = lapStats.fastestLapNumber === lap.lapNumber;
                  const isSlowest = lapStats.slowestLapNumber === lap.lapNumber;

                  return (
                    <tr key={lap.lapNumber} className="text-sm">
                      <td className="px-4 py-3.5 sm:px-5">
                        <span className="font-medium text-[var(--m3-on-surface)]">
                          Lap {lap.lapNumber}
                        </span>
                        {isFastest && (
                          <span className="ml-2 text-xs font-semibold text-[var(--m3-primary)]">
                            · Fastest
                          </span>
                        )}
                        {isSlowest && (
                          <span className="ml-2 text-xs font-semibold text-[var(--m3-error)]">
                            · Slowest
                          </span>
                        )}
                      </td>
                      <td className="font-mono-tabular px-4 py-3.5 text-right font-medium text-[var(--m3-on-surface)] sm:px-5">
                        {split.main}.{split.centiseconds}
                      </td>
                      <td className="font-mono-tabular px-4 py-3.5 text-right text-[var(--m3-on-surface-variant)] sm:px-5">
                        {total.main}.{total.centiseconds}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
