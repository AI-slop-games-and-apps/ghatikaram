import { Pause, Play, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { formatCountdown, parseDurationToMs } from '../utils/timeFormat';
import { getTimerProgressRatio, TIMER_PRESETS } from '../utils/timerLogic';
import type { TimerItem } from '../utils/types';

interface TimerViewProps {
  timers: TimerItem[];
  onAddTimer: (label: string, durationMs: number, autoStart?: boolean) => void;
  onToggleTimer: (id: string) => void;
  onResetTimer: (id: string) => void;
  onAddMinute: (id: string) => void;
  onDeleteTimer: (id: string) => void;
}

const RING_RADIUS = 56;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function TimerView({
  timers,
  onAddTimer,
  onToggleTimer,
  onResetTimer,
  onAddMinute,
  onDeleteTimer,
}: TimerViewProps) {
  const [hours, setHours] = useState(0);
  const [minutes, setMinutes] = useState(5);
  const [seconds, setSeconds] = useState(0);
  const [label, setLabel] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const durationMs = parseDurationToMs(hours, minutes, seconds);
    if (durationMs <= 0) {
      setError('Set a duration of at least 1 second.');
      return;
    }
    setError(null);
    onAddTimer(label.trim() || 'Custom Timer', durationMs, true);
    setLabel('');
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
      {/* Left Column: Quick Presets & Custom Creator */}
      <section
        aria-label="Create timer"
        className="rounded-3xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] p-6 lg:col-span-5"
      >
        <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--m3-on-surface)]">
          Timer
        </h1>
        <p className="mt-1 text-sm text-[var(--m3-on-surface-variant)]">
          Launch a preset or start a custom countdown.
        </p>

        {/* Quick Presets */}
        <div className="mt-5">
          <p className="mb-2 text-xs font-medium text-[var(--m3-on-surface-variant)]">
            Quick presets
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            {TIMER_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => onAddTimer(preset.label, preset.durationMs, true)}
                className="min-h-[44px] rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-lowest)] px-3 py-2 text-sm font-medium text-[var(--m3-on-surface)] transition-colors duration-150 hover:border-[var(--m3-primary)] hover:bg-[var(--m3-secondary-container)]/40 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[var(--m3-primary)]"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Custom Countdown Form */}
        <form onSubmit={handleCreateCustom} className="mt-6 border-t border-[var(--m3-outline-variant)] pt-6">
          <p className="mb-3 text-xs font-medium text-[var(--m3-on-surface-variant)]">
            Custom duration
          </p>
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label
                htmlFor="timer-hours"
                className="mb-1 block text-xs text-[var(--m3-on-surface-variant)]"
              >
                Hours
              </label>
              <input
                id="timer-hours"
                type="number"
                min={0}
                max={99}
                value={hours}
                onChange={(e) => {
                  setHours(Number(e.target.value));
                  setError(null);
                }}
                className="font-mono-tabular min-h-[44px] w-full rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-lowest)] px-3 py-2 text-center text-lg font-semibold text-[var(--m3-on-surface)] focus:border-[var(--m3-primary)] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="timer-minutes"
                className="mb-1 block text-xs text-[var(--m3-on-surface-variant)]"
              >
                Minutes
              </label>
              <input
                id="timer-minutes"
                type="number"
                min={0}
                max={59}
                value={minutes}
                onChange={(e) => {
                  setMinutes(Number(e.target.value));
                  setError(null);
                }}
                className="font-mono-tabular min-h-[44px] w-full rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-lowest)] px-3 py-2 text-center text-lg font-semibold text-[var(--m3-on-surface)] focus:border-[var(--m3-primary)] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="timer-seconds"
                className="mb-1 block text-xs text-[var(--m3-on-surface-variant)]"
              >
                Seconds
              </label>
              <input
                id="timer-seconds"
                type="number"
                min={0}
                max={59}
                value={seconds}
                onChange={(e) => {
                  setSeconds(Number(e.target.value));
                  setError(null);
                }}
                className="font-mono-tabular min-h-[44px] w-full rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-lowest)] px-3 py-2 text-center text-lg font-semibold text-[var(--m3-on-surface)] focus:border-[var(--m3-primary)] focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-3">
            <label
              htmlFor="timer-label"
              className="mb-1 block text-xs text-[var(--m3-on-surface-variant)]"
            >
              Label (optional)
            </label>
            <input
              id="timer-label"
              type="text"
              maxLength={40}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Pour-over coffee"
              className="min-h-[44px] w-full rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-lowest)] px-3.5 py-2 text-sm text-[var(--m3-on-surface)] placeholder:text-[var(--m3-on-surface-variant)] focus:border-[var(--m3-primary)] focus:outline-none"
            />
          </div>

          {error && (
            <p role="alert" className="mt-2 text-xs font-medium text-[var(--m3-error)]">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--m3-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--m3-on-primary)] transition-opacity duration-150 hover:opacity-92 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--m3-primary)]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Start New Timer
          </button>
        </form>
      </section>

      {/* Right Column: Active Timers */}
      <section aria-label="Active timers" className="lg:col-span-7">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-[var(--m3-on-surface)]">
            Active Timers
          </h2>
          <span className="text-xs text-[var(--m3-on-surface-variant)]">
            {timers.length} {timers.length === 1 ? 'timer' : 'timers'}
          </span>
        </div>

        {timers.length === 0 ? (
          <div className="rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-6 py-14 text-center">
            <p className="text-base font-medium text-[var(--m3-on-surface)]">No active timers</p>
            <p className="mt-1 text-sm text-[var(--m3-on-surface-variant)]">
              Pick a quick preset or create a custom countdown to get started.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {timers.map((timer) => {
              const ratio = getTimerProgressRatio(timer);
              const strokeOffset = RING_CIRCUMFERENCE * (1 - ratio);
              const statusLabel = timer.finished
                ? 'Finished'
                : timer.running
                  ? 'Running'
                  : 'Paused';

              return (
                <article
                  key={timer.id}
                  data-testid="timer-card"
                  className="rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-lowest)] p-5"
                >
                  <div className="flex flex-col items-center gap-5 sm:flex-row">
                    {/* Radial Progress Dial */}
                    <div className="relative flex h-32 w-32 shrink-0 items-center justify-center">
                      <svg className="h-32 w-32 -rotate-90" viewBox="0 0 132 132" aria-hidden="true">
                        <circle
                          cx="66"
                          cy="66"
                          r={RING_RADIUS}
                          fill="none"
                          stroke="var(--m3-surface-container-highest)"
                          strokeWidth="7"
                        />
                        <circle
                          cx="66"
                          cy="66"
                          r={RING_RADIUS}
                          fill="none"
                          stroke={timer.finished ? 'var(--m3-error)' : 'var(--m3-primary)'}
                          strokeWidth="7"
                          strokeLinecap="round"
                          strokeDasharray={RING_CIRCUMFERENCE}
                          strokeDashoffset={strokeOffset}
                        />
                      </svg>
                      <span className="font-mono-tabular absolute text-xl font-semibold text-[var(--m3-on-surface)]">
                        {formatCountdown(timer.remainingMs)}
                      </span>
                    </div>

                    {/* Metadata & Controls */}
                    <div className="flex min-w-0 flex-1 flex-col items-center text-center sm:items-start sm:text-left">
                      <h3 className="font-display text-lg font-semibold text-[var(--m3-on-surface)] truncate max-w-full">
                        {timer.label}
                      </h3>
                      <p className="mt-0.5 text-xs text-[var(--m3-on-surface-variant)]">
                        {statusLabel} <span aria-hidden="true">·</span> Total{' '}
                        {formatCountdown(timer.totalMs)}
                      </p>

                      <div className="mt-4 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                        <button
                          type="button"
                          onClick={() => onToggleTimer(timer.id)}
                          aria-label={
                            timer.running
                              ? `Pause ${timer.label}`
                              : `Start ${timer.label}`
                          }
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--m3-primary)] px-4 py-2 text-sm font-medium text-[var(--m3-on-primary)] transition-opacity duration-150 hover:opacity-92 whitespace-nowrap"
                        >
                          {timer.running ? (
                            <>
                              <Pause className="h-4 w-4" aria-hidden="true" />
                              Pause
                            </>
                          ) : (
                            <>
                              <Play className="h-4 w-4" aria-hidden="true" />
                              {timer.finished ? 'Restart' : 'Start'}
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => onAddMinute(timer.id)}
                          aria-label={`Add 1 minute to ${timer.label}`}
                          className="min-h-[44px] rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3.5 py-2 text-sm font-medium text-[var(--m3-on-surface)] transition-colors duration-150 hover:bg-[var(--m3-surface-container-high)] whitespace-nowrap"
                        >
                          +1:00
                        </button>

                        <button
                          type="button"
                          onClick={() => onResetTimer(timer.id)}
                          aria-label={`Reset ${timer.label}`}
                          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface-variant)] transition-colors duration-150 hover:bg-[var(--m3-surface-container-high)] hover:text-[var(--m3-on-surface)]"
                        >
                          <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onDeleteTimer(timer.id)}
                          aria-label={`Delete ${timer.label}`}
                          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[var(--m3-error)] transition-colors duration-150 hover:bg-[var(--m3-error-container)] hover:text-[var(--m3-on-error-container)]"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
