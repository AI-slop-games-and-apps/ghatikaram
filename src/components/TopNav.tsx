import { ArrowLeft, Settings } from 'lucide-react';
import type { NavTab } from '../utils/types';

interface TopNavProps {
  activeTab: NavTab;
  showSettings: boolean;
  onSelectTab: (tab: NavTab) => void;
  onToggleSettings: (open: boolean) => void;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string }> = [
  { id: 'clock', label: 'Clock' },
  { id: 'alarm', label: 'Alarm' },
  { id: 'timer', label: 'Timer' },
  { id: 'stopwatch', label: 'Stopwatch' },
];

const TAB_TITLES: Record<NavTab, string> = {
  clock: 'Clock',
  alarm: 'Alarm',
  timer: 'Timer',
  stopwatch: 'Stopwatch',
};

export function TopNav({
  activeTab,
  showSettings,
  onSelectTab,
  onToggleSettings,
}: TopNavProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--m3-outline-variant)] bg-[var(--m3-surface)]/92 backdrop-blur-md">
      {/* Desktop 3-zone Top Bar */}
      <div className="mx-auto hidden h-16 max-w-6xl items-center justify-between gap-8 px-6 md:flex lg:px-10">
        <button
          type="button"
          onClick={() => {
            onToggleSettings(false);
            onSelectTab('clock');
          }}
          className="font-display text-lg font-bold tracking-tight text-[var(--m3-on-surface)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--m3-primary)] rounded"
        >
          Clock (ഘടികാരം)
        </button>

        <nav aria-label="Primary navigation" className="flex items-center gap-8">
          {NAV_ITEMS.map((item) => {
            const isActive = !showSettings && activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => {
                  onToggleSettings(false);
                  onSelectTab(item.id);
                }}
                className={`relative py-5 text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--m3-primary)] ${
                  isActive
                    ? 'text-[var(--m3-primary)]'
                    : 'text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-[var(--m3-primary)]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          {showSettings ? (
            <button
              type="button"
              onClick={() => onToggleSettings(false)}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-4 py-2 text-sm font-medium text-[var(--m3-on-surface)] transition-colors duration-150 hover:bg-[var(--m3-surface-container-high)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--m3-primary)]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onToggleSettings(true)}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-4 py-2 text-sm font-medium text-[var(--m3-on-surface)] transition-colors duration-150 hover:bg-[var(--m3-surface-container-high)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--m3-primary)]"
            >
              <Settings className="h-4 w-4 text-[var(--m3-on-surface-variant)]" aria-hidden="true" />
              Settings
            </button>
          )}
        </div>
      </div>

      {/* Mobile Compact Top App Bar (52px height) */}
      <div className="flex h-[52px] items-center justify-between px-4 md:hidden">
        <div className="flex items-center gap-2 min-w-0">
          {showSettings && (
            <button
              type="button"
              aria-label="Back to clock"
              onClick={() => onToggleSettings(false)}
              className="flex min-h-[44px] min-w-[44px] -ml-2 items-center justify-center rounded-xl text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)] focus-visible:outline-2 focus-visible:outline-[var(--m3-primary)]"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
          <span className="font-display text-base font-semibold tracking-tight text-[var(--m3-on-surface)] truncate">
            {showSettings ? 'Settings' : activeTab === 'clock' ? 'Clock (ഘടികാരം)' : TAB_TITLES[activeTab]}
          </span>
        </div>

        {!showSettings && (
          <button
            type="button"
            aria-label="Open Settings"
            onClick={() => onToggleSettings(true)}
            className="flex min-h-[44px] min-w-[44px] -mr-2 items-center justify-center rounded-xl text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] hover:text-[var(--m3-on-surface)] focus-visible:outline-2 focus-visible:outline-[var(--m3-primary)]"
          >
            <Settings className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </div>
    </header>
  );
}
