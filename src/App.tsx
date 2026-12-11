/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AlarmView } from './components/AlarmView';
import { BottomNav } from './components/BottomNav';
import { RingingOverlay } from './components/RingingOverlay';
import { SettingsView } from './components/SettingsView';
import { StopwatchView } from './components/StopwatchView';
import { TimerView } from './components/TimerView';
import { TopNav } from './components/TopNav';
import { WorldClockView } from './components/WorldClockView';
import { useClockApp } from './hooks/useClockApp';

export default function App() {
  const app = useClockApp();

  return (
    <div className="flex min-h-screen flex-col bg-[var(--m3-surface)] text-[var(--m3-on-surface)]">
      <TopNav
        activeTab={app.activeTab}
        showSettings={app.showSettings}
        onSelectTab={app.setActiveTab}
        onToggleSettings={app.setShowSettings}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-6 sm:px-6 md:pb-12 md:pt-8 lg:px-10">
        {app.showSettings ? (
          <SettingsView
            settings={app.settings}
            audioWarning={app.audioWarning}
            onUpdateSettings={app.updateSettings}
            onPreviewTone={app.previewTone}
            onClose={() => app.setShowSettings(false)}
          />
        ) : app.activeTab === 'clock' ? (
          <WorldClockView
            now={app.now}
            worldCityIds={app.worldCityIds}
            settings={app.settings}
            onAddCity={app.addWorldCity}
            onRemoveCity={app.removeWorldCity}
          />
        ) : app.activeTab === 'alarm' ? (
          <AlarmView
            now={app.now}
            alarms={app.alarms}
            settings={app.settings}
            onSaveAlarm={app.saveAlarm}
            onToggleAlarm={app.toggleAlarmEnabled}
            onDeleteAlarm={app.deleteAlarm}
            onTestAlarm={app.testAlarmRing}
          />
        ) : app.activeTab === 'timer' ? (
          <TimerView
            timers={app.timers}
            onAddTimer={app.addTimer}
            onToggleTimer={app.toggleTimerById}
            onResetTimer={app.resetTimerById}
            onAddMinute={app.addMinuteById}
            onDeleteTimer={app.deleteTimerById}
          />
        ) : (
          <StopwatchView
            running={app.stopwatchRunning}
            elapsedMs={app.stopwatchElapsedMs}
            laps={app.stopwatchLaps}
            onToggle={app.toggleStopwatch}
            onLap={app.lapStopwatch}
            onReset={app.resetStopwatch}
          />
        )}
      </main>

      <BottomNav
        activeTab={app.activeTab}
        showSettings={app.showSettings}
        onSelectTab={(tab) => {
          app.setShowSettings(false);
          app.setActiveTab(tab);
        }}
      />

      {app.ringEvent && (
        <RingingOverlay
          event={app.ringEvent}
          audioWarning={app.audioWarning}
          onDismiss={app.dismissRing}
          onSnooze={app.snoozeRing}
          onRetryAudio={app.retryRingAudio}
        />
      )}
    </div>
  );
}
