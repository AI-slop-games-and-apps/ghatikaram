import { BellRing, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  DAY_LABELS_SHORT,
  findSoonestAlarm,
  formatAlarmCountdown,
  formatRepeatDays,
  validateAlarmTime,
} from '../utils/alarmLogic';
import { formatHourMinute, pad2 } from '../utils/timeFormat';
import type { AlarmItem, ChimeTone, ClockSettings } from '../utils/types';

interface AlarmViewProps {
  now: Date;
  alarms: AlarmItem[];
  settings: ClockSettings;
  onSaveAlarm: (
    draft: Omit<AlarmItem, 'id' | 'enabled' | 'snoozedUntilMs'> & { id?: string },
  ) => void;
  onToggleAlarm: (id: string) => void;
  onDeleteAlarm: (id: string) => void;
  onTestAlarm: (alarm: AlarmItem) => void;
}

const TONE_OPTIONS: Array<{ value: ChimeTone; label: string }> = [
  { value: 'dawn', label: 'Dawn' },
  { value: 'pulse', label: 'Pulse' },
  { value: 'chime', label: 'Chime' },
];

export function AlarmView({
  now,
  alarms,
  settings,
  onSaveAlarm,
  onToggleAlarm,
  onDeleteAlarm,
  onTestAlarm,
}: AlarmViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [timeInput, setTimeInput] = useState('07:30');
  const [labelInput, setLabelInput] = useState('');
  const [repeatDays, setRepeatDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [toneInput, setToneInput] = useState<ChimeTone>(settings.defaultTone);
  const [formError, setFormError] = useState<string | null>(null);

  const soonest = useMemo(() => findSoonestAlarm(alarms, now), [alarms, now]);

  const openCreateModal = () => {
    setEditingId(undefined);
    setTimeInput('07:30');
    setLabelInput('');
    setRepeatDays([1, 2, 3, 4, 5]);
    setToneInput(settings.defaultTone);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (alarm: AlarmItem) => {
    setEditingId(alarm.id);
    setTimeInput(`${pad2(alarm.hour)}:${pad2(alarm.minute)}`);
    setLabelInput(alarm.label);
    setRepeatDays([...alarm.repeatDays]);
    setToneInput(alarm.tone);
    setFormError(null);
    setModalOpen(true);
  };

  const toggleDay = (day: number) => {
    setRepeatDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort((a, b) => a - b),
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parts = timeInput.split(':');
    if (parts.length !== 2) {
      setFormError('Enter a valid time in HH:MM format.');
      return;
    }
    const hour = Number(parts[0]);
    const minute = Number(parts[1]);
    const err = validateAlarmTime(hour, minute);
    if (err) {
      setFormError(err);
      return;
    }

    onSaveAlarm({
      id: editingId,
      hour,
      minute,
      label: labelInput.trim() || 'Alarm',
      repeatDays,
      tone: toneInput,
    });
    setModalOpen(false);
  };

  return (
    <div className="mx-auto max-w-4xl">
      {/* Header & Next Alarm Summary */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--m3-on-surface)]">
            Alarms
          </h1>
          <p className="mt-0.5 text-sm text-[var(--m3-on-surface-variant)]">
            {soonest
              ? `Next alarm (${soonest.alarm.label}) in ${formatAlarmCountdown(soonest.nextTime, now)}`
              : 'All alarms are currently off'}
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--m3-primary)] px-4 py-2 text-sm font-medium text-[var(--m3-on-primary)] transition-opacity duration-150 hover:opacity-92 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--m3-primary)]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Alarm
        </button>
      </div>

      {alarms.length === 0 ? (
        <div className="rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-6 py-14 text-center">
          <p className="text-base font-medium text-[var(--m3-on-surface)]">No alarms scheduled</p>
          <p className="mt-1 text-sm text-[var(--m3-on-surface-variant)]">
            Create an alarm with custom repeat days and chime tones.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {alarms.map((alarm) => {
            const formatted = formatHourMinute(alarm.hour, alarm.minute, settings.use24Hour);
            const repeatText = formatRepeatDays(alarm.repeatDays);
            return (
              <li
                key={alarm.id}
                className="rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-lowest)] p-4 sm:p-5"
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-1.5">
                      <span
                        className={`font-mono-tabular text-3xl font-semibold sm:text-4xl ${
                          alarm.enabled
                            ? 'text-[var(--m3-on-surface)]'
                            : 'text-[var(--m3-on-surface-variant)] opacity-65'
                        }`}
                      >
                        {formatted.time}
                      </span>
                      {formatted.period && (
                        <span
                          className={`text-sm font-semibold ${
                            alarm.enabled
                              ? 'text-[var(--m3-primary)]'
                              : 'text-[var(--m3-on-surface-variant)] opacity-65'
                          }`}
                        >
                          {formatted.period}
                        </span>
                      )}
                    </div>

                    <p className="mt-1 text-sm font-medium text-[var(--m3-on-surface)] truncate">
                      {alarm.label}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--m3-on-surface-variant)] truncate">
                      {repeatText} <span aria-hidden="true">·</span> Tone:{' '}
                      <span className="capitalize">{alarm.tone}</span>
                      {alarm.snoozedUntilMs ? ' · Snoozed' : ''}
                    </p>
                  </div>

                  {/* Material 3 Switch */}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={alarm.enabled}
                    aria-label={`Toggle ${alarm.label}`}
                    onClick={() => onToggleAlarm(alarm.id)}
                    className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border-2 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--m3-primary)] ${
                      alarm.enabled
                        ? 'border-[var(--m3-primary)] bg-[var(--m3-primary)]'
                        : 'border-[var(--m3-outline)] bg-[var(--m3-surface-container-highest)]'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 rounded-full transition-transform duration-150 ${
                        alarm.enabled
                          ? 'translate-x-7 bg-[var(--m3-on-primary)]'
                          : 'translate-x-1 bg-[var(--m3-outline)]'
                      }`}
                    />
                  </button>
                </div>

                {/* Action Bar (kept cleanly inside card bounds on mobile) */}
                <div className="mt-4 flex items-center justify-end gap-2 border-t border-[var(--m3-outline-variant)]/60 pt-3">
                  <button
                    type="button"
                    onClick={() => onTestAlarm(alarm)}
                    aria-label={`Test ${alarm.label}`}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-[var(--m3-primary)] transition-colors duration-150 hover:bg-[var(--m3-secondary-container)]/50 whitespace-nowrap"
                  >
                    <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
                    Test
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(alarm)}
                    aria-label={`Edit ${alarm.label}`}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-[var(--m3-on-surface-variant)] transition-colors duration-150 hover:bg-[var(--m3-surface-container)] hover:text-[var(--m3-on-surface)] whitespace-nowrap"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteAlarm(alarm.id)}
                    aria-label={`Delete ${alarm.label}`}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-[var(--m3-error)] transition-colors duration-150 hover:bg-[var(--m3-error-container)] hover:text-[var(--m3-on-error-container)] whitespace-nowrap"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Delete
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Create / Edit Alarm Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="alarm-dialog-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
        >
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-md rounded-t-3xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-lowest)] p-6 sm:rounded-3xl"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2
                id="alarm-dialog-title"
                className="font-display text-lg font-semibold text-[var(--m3-on-surface)]"
              >
                {editingId ? 'Edit Alarm' : 'New Alarm'}
              </h2>
              <button
                type="button"
                aria-label="Close alarm dialog"
                onClick={() => setModalOpen(false)}
                className="flex min-h-[44px] min-w-[44px] -mr-2 items-center justify-center rounded-xl text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="alarm-time-input"
                  className="mb-1.5 block text-xs font-medium text-[var(--m3-on-surface-variant)]"
                >
                  Time
                </label>
                <input
                  id="alarm-time-input"
                  type="time"
                  required
                  value={timeInput}
                  onChange={(e) => {
                    setTimeInput(e.target.value);
                    setFormError(null);
                  }}
                  className="font-mono-tabular min-h-[52px] w-full rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-4 py-2 text-2xl font-semibold text-[var(--m3-on-surface)] focus:border-[var(--m3-primary)] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="alarm-label-input"
                  className="mb-1.5 block text-xs font-medium text-[var(--m3-on-surface-variant)]"
                >
                  Label
                </label>
                <input
                  id="alarm-label-input"
                  type="text"
                  maxLength={48}
                  value={labelInput}
                  onChange={(e) => setLabelInput(e.target.value)}
                  placeholder="Morning routine"
                  className="min-h-[44px] w-full rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-4 py-2 text-sm text-[var(--m3-on-surface)] placeholder:text-[var(--m3-on-surface-variant)] focus:border-[var(--m3-primary)] focus:outline-none"
                />
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-medium text-[var(--m3-on-surface-variant)]">
                  Repeat days
                </span>
                <div className="grid grid-cols-7 gap-1.5">
                  {DAY_LABELS_SHORT.map((dayLabel, idx) => {
                    const active = repeatDays.includes(idx);
                    return (
                      <button
                        key={dayLabel}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleDay(idx)}
                        className={`min-h-[40px] rounded-xl text-xs font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[var(--m3-primary)] ${
                          active
                            ? 'bg-[var(--m3-primary)] text-[var(--m3-on-primary)]'
                            : 'border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-high)]'
                        }`}
                      >
                        {dayLabel.slice(0, 2)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="alarm-tone-select"
                  className="mb-1.5 block text-xs font-medium text-[var(--m3-on-surface-variant)]"
                >
                  Chime tone
                </label>
                <select
                  id="alarm-tone-select"
                  value={toneInput}
                  onChange={(e) => setToneInput(e.target.value as ChimeTone)}
                  className="min-h-[44px] w-full rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3.5 py-2 text-sm text-[var(--m3-on-surface)] focus:border-[var(--m3-primary)] focus:outline-none"
                >
                  {TONE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {formError && (
                <p role="alert" className="text-xs font-medium text-[var(--m3-error)]">
                  {formError}
                </p>
              )}
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-h-[44px] rounded-xl border border-[var(--m3-outline-variant)] px-4 py-2 text-sm font-medium text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-[var(--m3-primary)] px-5 py-2 text-sm font-semibold text-[var(--m3-on-primary)] hover:opacity-92"
              >
                Save Alarm
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
