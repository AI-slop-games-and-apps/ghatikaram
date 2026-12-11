import { AlarmClock, Clock, Hourglass, Timer } from 'lucide-react';
import type { NavTab } from '../utils/types';

interface BottomNavProps {
  activeTab: NavTab;
  showSettings: boolean;
  onSelectTab: (tab: NavTab) => void;
}

const ITEMS: Array<{ id: NavTab; label: string; icon: typeof Clock }> = [
  { id: 'clock', label: 'Clock', icon: Clock },
  { id: 'alarm', label: 'Alarm', icon: AlarmClock },
  { id: 'timer', label: 'Timer', icon: Hourglass },
  { id: 'stopwatch', label: 'Stopwatch', icon: Timer },
];

export function BottomNav({ activeTab, showSettings, onSelectTab }: BottomNavProps) {
  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)]/95 backdrop-blur-md md:hidden"
    >
      <div className="grid h-16 grid-cols-4 items-center px-2">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = !showSettings && activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelectTab(item.id)}
              className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl focus-visible:outline-2 focus-visible:outline-[var(--m3-primary)]"
            >
              <span
                className={`flex h-7 w-14 items-center justify-center rounded-full transition-colors duration-150 ${
                  isActive
                    ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                    : 'text-[var(--m3-on-surface-variant)]'
                }`}
              >
                <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <span
                className={`text-[11px] font-medium leading-none tracking-tight whitespace-nowrap ${
                  isActive ? 'text-[var(--m3-on-surface)]' : 'text-[var(--m3-on-surface-variant)]'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
