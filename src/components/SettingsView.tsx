import { Volume2, X } from 'lucide-react';
import { useState } from 'react';
import { MATERIAL3_COLOR_SEEDS } from '../utils/themeSeeds';
import type { ChimeTone, ClockSettings } from '../utils/types';

interface SettingsViewProps {
  settings: ClockSettings;
  audioWarning: string | null;
  onUpdateSettings: (patch: Partial<ClockSettings>) => void;
  onPreviewTone: (tone: ChimeTone) => void;
  onClose: () => void;
}

type SettingsTab = 'clock' | 'appearance' | 'about';

const TABS: Array<{ id: SettingsTab; label: string }> = [
  { id: 'clock', label: 'Clock' },
  { id: 'appearance', label: 'Appearance' },
  { id: 'about', label: 'About' },
];

const TONE_OPTIONS: Array<{ value: ChimeTone; label: string }> = [
  { value: 'dawn', label: 'Dawn' },
  { value: 'pulse', label: 'Pulse' },
  { value: 'chime', label: 'Chime' },
];

function SettingsSwitch({
  checked,
  label,
  onToggle,
}: {
  checked: boolean;
  label: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full p-1 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--m3-primary)] ${
        checked
          ? 'bg-[var(--m3-primary)]'
          : 'bg-[#C4CDD0] dark:bg-[var(--m3-outline)]/60'
      }`}
    >
      <span
        className={`inline-block h-6 w-6 rounded-full bg-white shadow-xs transition-transform duration-150 ${
          checked ? 'translate-x-6' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

export function SettingsView({
  settings,
  audioWarning,
  onUpdateSettings,
  onPreviewTone,
  onClose,
}: SettingsViewProps) {
  const [activeSubTab, setActiveSubTab] = useState<SettingsTab>('appearance');

  const followSystem = settings.theme === 'system';
  const isDarkExplicit = settings.theme === 'dark';

  const handleToggleFollowSystem = () => {
    if (followSystem) {
      const prefersDark =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
      onUpdateSettings({ theme: prefersDark ? 'dark' : 'light' });
    } else {
      onUpdateSettings({ theme: 'system' });
    }
  };

  const handleToggleDarkTheme = () => {
    onUpdateSettings({ theme: isDarkExplicit ? 'light' : 'dark' });
  };

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-[var(--m3-outline-variant)]/70 bg-[var(--m3-surface-container-lowest)] p-6 sm:p-8">
      {/* Header matching reference: Title + Subtitle left, X close button right */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--m3-on-surface)] sm:text-[26px]">
            Clock Settings
          </h1>
          <p className="mt-1 text-sm text-[var(--m3-on-surface-variant)]">
            Customize clock preferences, theme, sound, and source details
          </p>
        </div>

        <button
          type="button"
          aria-label="Close settings"
          onClick={onClose}
          className="flex min-h-[44px] min-w-[44px] -mr-2 -mt-1 shrink-0 items-center justify-center rounded-full text-[var(--m3-on-surface-variant)] transition-colors duration-150 hover:bg-[var(--m3-surface-container)] hover:text-[var(--m3-on-surface)] focus-visible:outline-2 focus-visible:outline-[var(--m3-primary)]"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Full-width Pill Segmented Tab Control */}
      <div
        role="tablist"
        aria-label="Settings sections"
        className="mt-6 grid grid-cols-3 items-center rounded-full border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-lowest)] p-1"
      >
        {TABS.map((tab) => {
          const selected = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveSubTab(tab.id)}
              className={`min-h-[40px] rounded-full px-3 py-2 text-sm transition-colors duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[var(--m3-primary)] ${
                selected
                  ? 'bg-[var(--m3-secondary-container)] font-semibold text-[var(--m3-on-secondary-container)]'
                  : 'font-medium text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Clock Preferences & Sound */}
      {activeSubTab === 'clock' && (
        <div role="tabpanel" aria-label="Clock settings" className="mt-6 space-y-3.5">
          <div className="flex items-center justify-between gap-4 rounded-2xl bg-[var(--m3-surface-container-low)] px-5 py-4">
            <div className="min-w-0">
              <p className="text-[15px] font-semibold text-[var(--m3-on-surface)]">
                24-Hour Clock
              </p>
              <p className="mt-0.5 text-sm text-[var(--m3-on-surface-variant)]">
                Display local time, world cities, and alarms in 24-hour format
              </p>
            </div>
            <SettingsSwitch
              checked={settings.use24Hour}
              label="Use 24-hour clock"
              onToggle={() => onUpdateSettings({ use24Hour: !settings.use24Hour })}
            />
          </div>

          <div className="flex items-center justify-between gap-4 rounded-2xl bg-[var(--m3-surface-container-low)] px-5 py-4">
            <div className="min-w-0">
              <p className="text-[15px] font-semibold text-[var(--m3-on-surface)]">
                Show Seconds
              </p>
              <p className="mt-0.5 text-sm text-[var(--m3-on-surface-variant)]">
                Display live seconds on the digital readout and analog sweep hand
              </p>
            </div>
            <SettingsSwitch
              checked={settings.showSeconds}
              label="Show seconds"
              onToggle={() => onUpdateSettings({ showSeconds: !settings.showSeconds })}
            />
          </div>

          <div className="flex items-center justify-between gap-4 rounded-2xl bg-[var(--m3-surface-container-low)] px-5 py-4">
            <div className="min-w-0">
              <p className="text-[15px] font-semibold text-[var(--m3-on-surface)]">
                Show Analog Dial
              </p>
              <p className="mt-0.5 text-sm text-[var(--m3-on-surface-variant)]">
                Pair the digital readout with the analog clock face
              </p>
            </div>
            <SettingsSwitch
              checked={settings.showAnalogDial}
              label="Show analog dial"
              onToggle={() => onUpdateSettings({ showAnalogDial: !settings.showAnalogDial })}
            />
          </div>

          <div className="pt-2">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-[15px] font-semibold text-[var(--m3-on-surface)]">
                Default Chime Tone
              </h2>
              <button
                type="button"
                onClick={() => onPreviewTone(settings.defaultTone)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--m3-secondary-container)] px-3.5 py-1.5 text-xs font-semibold text-[var(--m3-on-secondary-container)] transition-opacity duration-150 hover:opacity-90 whitespace-nowrap"
              >
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                Preview Sound
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {TONE_OPTIONS.map((tone) => {
                const selected = settings.defaultTone === tone.value;
                return (
                  <button
                    key={tone.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onUpdateSettings({ defaultTone: tone.value })}
                    className={`min-h-[48px] rounded-2xl px-4 py-3 text-sm transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[var(--m3-primary)] ${
                      selected
                        ? 'bg-[var(--m3-secondary-container)] font-semibold text-[var(--m3-on-secondary-container)]'
                        : 'bg-[var(--m3-surface-container-low)] font-medium text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)]'
                    }`}
                  >
                    {tone.label}
                  </button>
                );
              })}
            </div>

            {audioWarning && (
              <p role="status" className="mt-3 text-xs text-[var(--m3-error)]">
                {audioWarning}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Appearance (Matches Reference Image Layout & Visual Language) */}
      {activeSubTab === 'appearance' && (
        <div role="tabpanel" aria-label="Appearance settings" className="mt-6">
          {/* Card 1: Follow System Theme & Accent */}
          <div className="flex items-center justify-between gap-4 rounded-2xl bg-[var(--m3-surface-container-low)] px-5 py-4">
            <div className="min-w-0">
              <p className="text-[15px] font-semibold text-[var(--m3-on-surface)]">
                Follow System Theme &amp; Accent
              </p>
              <p className="mt-0.5 text-sm leading-snug text-[var(--m3-on-surface-variant)]">
                Uses Debian (xdg-desktop-portal) or Android (Material You) theme &amp; accent palette
              </p>
            </div>
            <SettingsSwitch
              checked={followSystem}
              label="Follow System Theme and Accent"
              onToggle={handleToggleFollowSystem}
            />
          </div>

          {/* Section: Material 3 Color Seed (2x2 Grid) */}
          <div className="mt-6">
            <h2 className="mb-3 text-[15px] font-semibold text-[var(--m3-on-surface)]">
              Material 3 Color Seed
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {MATERIAL3_COLOR_SEEDS.map((seed) => {
                const selected = settings.colorSeed === seed.id;
                return (
                  <button
                    key={seed.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onUpdateSettings({ colorSeed: seed.id })}
                    className={`flex min-h-[52px] items-center gap-3 rounded-2xl px-4 py-3 text-left text-[15px] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[var(--m3-primary)] ${
                      selected
                        ? 'bg-[var(--m3-secondary-container)] font-semibold text-[var(--m3-on-secondary-container)]'
                        : 'bg-[var(--m3-surface-container-low)] font-medium text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-4 w-4 shrink-0 rounded-full"
                      style={{ backgroundColor: seed.swatch }}
                    />
                    <span className="truncate">{seed.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Card 2: Dark Theme */}
          <div className="mt-5 flex items-center justify-between gap-4 rounded-2xl bg-[var(--m3-surface-container-low)] px-5 py-4">
            <div className="min-w-0">
              <p className="text-[15px] font-semibold text-[var(--m3-on-surface)]">
                Dark Theme
              </p>
              <p className="mt-0.5 text-sm text-[var(--m3-on-surface-variant)]">
                Updates MaterialTheme.qml default appearance
              </p>
            </div>
            <SettingsSwitch
              checked={isDarkExplicit}
              label="Dark Theme"
              onToggle={handleToggleDarkTheme}
            />
          </div>
        </div>
      )}

      {/* Tab 3: About & Source Details */}
      {activeSubTab === 'about' && (
        <div role="tabpanel" aria-label="About Clock (ഘടികാരം)" className="mt-6 space-y-3.5">
          <div className="rounded-2xl bg-[var(--m3-surface-container-low)] px-5 py-4">
            <p className="text-[15px] font-semibold text-[var(--m3-on-surface)]">
              Clock (ഘടികാരം)
            </p>
            <p className="mt-1 text-sm text-[var(--m3-on-surface-variant)]">
              Version 1.0.0 <span aria-hidden="true">·</span> Package ID:{' '}
              <span className="font-mono-tabular">org.example.meridianclock</span>{' '}
              <span aria-hidden="true">·</span> MIT License
            </p>
          </div>

          <div className="rounded-2xl bg-[var(--m3-surface-container-low)] px-5 py-4">
            <p className="text-[15px] font-semibold text-[var(--m3-on-surface)]">
              Cross-Platform Targets
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[var(--m3-on-surface-variant)]">
              <li>Web (React + TypeScript + Vite + Tailwind CSS Material 3)</li>
              <li>Debian Linux (.deb for amd64 and arm64 via Qt 6 QML + C++20)</li>
              <li>Android (.apk for arm64-v8a and armeabi-v7a via Qt 6 + NDK)</li>
            </ul>
          </div>

          <div className="rounded-2xl bg-[var(--m3-surface-container-low)] px-5 py-4">
            <p className="text-[15px] font-semibold text-[var(--m3-on-surface)]">
              Storage &amp; Privacy
            </p>
            <p className="mt-1 text-sm text-[var(--m3-on-surface-variant)]">
              All world clocks, alarms, timers, and synthesized chimes run 100% locally on your
              device with zero cloud uploads.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
