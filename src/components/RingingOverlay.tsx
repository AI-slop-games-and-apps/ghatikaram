import { BellRing, Volume2 } from 'lucide-react';
import type { ActiveRingEvent } from '../utils/types';

interface RingingOverlayProps {
  event: ActiveRingEvent;
  audioWarning: string | null;
  onDismiss: () => void;
  onSnooze: () => void;
  onRetryAudio: () => void;
}

export function RingingOverlay({
  event,
  audioWarning,
  onDismiss,
  onSnooze,
  onRetryAudio,
}: RingingOverlayProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ringing-overlay-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-3xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-lowest)] p-6 text-center shadow-xl sm:p-8">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]">
          <BellRing className="h-8 w-8" aria-hidden="true" />
        </div>

        <p className="mt-4 text-sm font-medium text-[var(--m3-primary)]">
          {event.kind === 'alarm' ? 'Alarm Ringing' : 'Timer Complete'}
        </p>
        <h2
          id="ringing-overlay-title"
          className="font-display mt-1 text-2xl font-bold text-[var(--m3-on-surface)]"
        >
          {event.title}
        </h2>
        <p className="font-mono-tabular mt-1 text-base text-[var(--m3-on-surface-variant)]">
          {event.subtitle}
        </p>

        {audioWarning && (
          <div className="mt-4 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-4 py-3 text-left">
            <p className="text-xs text-[var(--m3-on-surface-variant)]">{audioWarning}</p>
            <button
              type="button"
              onClick={onRetryAudio}
              className="mt-2 inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[var(--m3-secondary-container)] px-3 py-1.5 text-xs font-semibold text-[var(--m3-on-secondary-container)]"
            >
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              Enable Sound
            </button>
          </div>
        )}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          {event.kind === 'alarm' && (
            <button
              type="button"
              onClick={onSnooze}
              className="min-h-[48px] flex-1 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-4 py-2.5 text-sm font-semibold text-[var(--m3-on-surface)] transition-colors duration-150 hover:bg-[var(--m3-surface-container-high)]"
            >
              Snooze 9 min
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            className="min-h-[48px] flex-1 rounded-xl bg-[var(--m3-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--m3-on-primary)] transition-opacity duration-150 hover:opacity-92"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
}
