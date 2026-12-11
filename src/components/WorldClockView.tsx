import { Moon, Plus, Search, Sun, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatFullDate, formatTimeParts, getLocalTimeZoneLabel } from '../utils/timeFormat';
import type { ClockSettings } from '../utils/types';
import { filterCities, getCityTimeInfo, WORLD_CITY_DIRECTORY } from '../utils/worldClock';
import { AnalogClock } from './AnalogClock';

interface WorldClockViewProps {
  now: Date;
  worldCityIds: string[];
  settings: ClockSettings;
  onAddCity: (cityId: string) => void;
  onRemoveCity: (cityId: string) => void;
}

export function WorldClockView({
  now,
  worldCityIds,
  settings,
  onAddCity,
  onRemoveCity,
}: WorldClockViewProps) {
  const [cityModalOpen, setCityModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const timeParts = formatTimeParts(now, settings.use24Hour);
  const dateLabel = formatFullDate(now);
  const localTz = getLocalTimeZoneLabel(now);

  const selectedCities = useMemo(() => {
    return worldCityIds
      .map((id) => WORLD_CITY_DIRECTORY.find((c) => c.id === id))
      .filter((c): c is NonNullable<typeof c> => Boolean(c));
  }, [worldCityIds]);

  const availableCities = useMemo(
    () => filterCities(searchQuery, worldCityIds),
    [searchQuery, worldCityIds],
  );

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
      {/* Primary Focal Anchor: Local Time & Analog Dial */}
      <section
        aria-label="Local time"
        className="flex flex-col items-center rounded-3xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-6 py-8 text-center lg:col-span-5 lg:py-10"
      >
        {settings.showAnalogDial && (
          <div className="mb-6">
            <AnalogClock now={now} showSeconds={settings.showSeconds} />
          </div>
        )}

        <div className="flex items-baseline justify-center" data-testid="local-digital-time">
          <span className="font-mono-tabular text-5xl font-semibold tracking-tight text-[var(--m3-on-surface)] sm:text-6xl">
            {timeParts.hours}:{timeParts.minutes}
          </span>
          {settings.showSeconds && (
            <span className="font-mono-tabular text-2xl font-medium text-[var(--m3-on-surface-variant)] sm:text-3xl">
              :{timeParts.seconds}
            </span>
          )}
          {timeParts.period && (
            <span className="ml-2 text-lg font-semibold text-[var(--m3-primary)]">
              {timeParts.period}
            </span>
          )}
        </div>

        <p className="mt-3 text-base font-medium text-[var(--m3-on-surface)]">{dateLabel}</p>
        <p className="mt-1 text-sm text-[var(--m3-on-surface-variant)]">
          {localTz.iana.replaceAll('_', ' ')} <span aria-hidden="true">·</span> {localTz.offsetLabel}
        </p>
      </section>

      {/* Secondary Column: World Clocks */}
      <section aria-label="World clocks" className="lg:col-span-7">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--m3-on-surface)]">
              World Clock
            </h1>
            <p className="mt-0.5 text-sm text-[var(--m3-on-surface-variant)]">
              {selectedCities.length === 0
                ? 'No cities tracked yet'
                : `${selectedCities.length} ${selectedCities.length === 1 ? 'city' : 'cities'} synced with IANA daylight rules`}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setCityModalOpen(true);
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--m3-primary)] px-4 py-2 text-sm font-medium text-[var(--m3-on-primary)] transition-opacity duration-150 hover:opacity-92 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--m3-primary)]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add City
          </button>
        </div>

        {selectedCities.length === 0 ? (
          <div className="rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-6 py-12 text-center">
            <p className="text-base font-medium text-[var(--m3-on-surface)]">
              Track cities across time zones
            </p>
            <p className="mt-1 text-sm text-[var(--m3-on-surface-variant)]">
              Add a city to compare local hours, offsets, and daytime windows at a glance.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[var(--m3-outline-variant)] overflow-hidden rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-lowest)]">
            {selectedCities.map((city) => {
              const info = getCityTimeInfo(city, now, settings.use24Hour);
              return (
                <li
                  key={city.id}
                  className="flex items-center justify-between gap-3 px-4 py-4 sm:px-5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h2 className="font-display text-base font-semibold text-[var(--m3-on-surface)] truncate">
                        {city.city}
                      </h2>
                      <span
                        className="inline-flex items-center gap-1 text-xs text-[var(--m3-on-surface-variant)] shrink-0"
                        title={info.isDaytime ? 'Daytime' : 'Nighttime'}
                      >
                        {info.isDaytime ? (
                          <Sun className="h-3.5 w-3.5 text-[var(--m3-primary)]" aria-hidden="true" />
                        ) : (
                          <Moon className="h-3.5 w-3.5 text-[var(--m3-tertiary)]" aria-hidden="true" />
                        )}
                        <span className="hidden sm:inline">
                          {info.isDaytime ? 'Day' : 'Night'}
                        </span>
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[var(--m3-on-surface-variant)] truncate">
                      {info.dayRelation} <span aria-hidden="true">·</span> {info.offsetDiffLabel}{' '}
                      <span aria-hidden="true">·</span> {city.country}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="flex items-baseline gap-1 text-right">
                      <span className="font-mono-tabular text-2xl font-semibold text-[var(--m3-on-surface)]">
                        {info.timeString}
                      </span>
                      {info.period && (
                        <span className="text-xs font-semibold text-[var(--m3-on-surface-variant)]">
                          {info.period}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove ${city.city}`}
                      onClick={() => onRemoveCity(city.id)}
                      className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[var(--m3-on-surface-variant)] transition-colors duration-150 hover:bg-[var(--m3-error-container)] hover:text-[var(--m3-on-error-container)] focus-visible:outline-2 focus-visible:outline-[var(--m3-primary)]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Add City Modal */}
      {cityModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-city-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
        >
          <div className="flex max-h-[82vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-lowest)] sm:rounded-3xl">
            <div className="flex items-center justify-between border-b border-[var(--m3-outline-variant)] px-6 py-4">
              <h2
                id="add-city-title"
                className="font-display text-lg font-semibold text-[var(--m3-on-surface)]"
              >
                Add World City
              </h2>
              <button
                type="button"
                aria-label="Close add city dialog"
                onClick={() => setCityModalOpen(false)}
                className="flex min-h-[44px] min-w-[44px] -mr-2 items-center justify-center rounded-xl text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="border-b border-[var(--m3-outline-variant)] px-6 py-3">
              <label htmlFor="city-search-input" className="sr-only">
                Search cities or time zones
              </label>
              <div className="relative flex items-center">
                <Search
                  className="pointer-events-none absolute left-3.5 h-4 w-4 text-[var(--m3-on-surface-variant)]"
                  aria-hidden="true"
                />
                <input
                  id="city-search-input"
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search city, country, or timezone..."
                  className="min-h-[44px] w-full rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] py-2 pl-10 pr-4 text-sm text-[var(--m3-on-surface)] placeholder:text-[var(--m3-on-surface-variant)] focus:border-[var(--m3-primary)] focus:outline-none"
                />
              </div>
            </div>

            <div className="overflow-y-auto px-3 py-2">
              {availableCities.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-[var(--m3-on-surface-variant)]">
                  No matching cities available to add.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--m3-outline-variant)]/60">
                  {availableCities.map((city) => {
                    const preview = getCityTimeInfo(city, now, settings.use24Hour);
                    return (
                      <li key={city.id}>
                        <button
                          type="button"
                          onClick={() => {
                            onAddCity(city.id);
                            setCityModalOpen(false);
                          }}
                          className="flex min-h-[56px] w-full items-center justify-between gap-4 rounded-xl px-3 py-2.5 text-left transition-colors duration-150 hover:bg-[var(--m3-surface-container)] focus-visible:outline-2 focus-visible:outline-[var(--m3-primary)]"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[var(--m3-on-surface)] truncate">
                              {city.city}
                            </p>
                            <p className="text-xs text-[var(--m3-on-surface-variant)] truncate">
                              {city.country} <span aria-hidden="true">·</span> {preview.offsetDiffLabel}
                            </p>
                          </div>
                          <span className="font-mono-tabular text-base font-semibold text-[var(--m3-primary)] shrink-0">
                            {preview.timeString} {preview.period}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
