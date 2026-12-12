# ghaṭikāraṁ — Feature & Porting Checklist

Canonical specification of screens and behaviors shared between the Web React app and the native Qt 6 QML app (`qt-qml-app/`).

## Navigation & Shell
- [x] **Responsive Shell**: Desktop top bar (`ghaṭikāraṁ` wordmark · `Clock | Alarm | Timer | Stopwatch` tabs · `Settings` button); Mobile compact top bar + fixed Material 3 bottom navigation bar.
- [x] **Navigation Hygiene**: Primary navigation exposes only core clock workflows; About/platform metadata lives under **Settings → About** with a clear **Back** action.
- [x] **Material 3 Theme Parity**: Seed `#006874` with Light, Dark, and System modes across Web CSS custom properties and Qt `MaterialTheme.qml`.

## 1. World Clock (`Clock`)
- [x] Live Swiss/Material 3 analog clock dial with hour, minute, and optional second hand.
- [x] Tabular digital time readout, full formatted date, local IANA timezone, and UTC offset.
- [x] Live world cities list (seeded with London, Tokyo, New York, Sydney) with DST-aware IANA time, day/night indicator (icon + text), relative offset (`+9 hr`, `-5 hr`), and day relation (`Today`, `Tomorrow`, `Yesterday`).
- [x] Searchable **Add City** dialog (30+ cities) and per-city remove button, persisted locally.

## 2. Alarms (`Alarm`)
- [x] Live next-alarm countdown summary.
- [x] Alarm list showing time, label, repeat schedule, chime tone, Material 3 on/off switch, Test Ring, Edit, and Delete actions.
- [x] **Create / Edit Alarm** dialog with time validation, label, Sun–Sat repeat day toggles, and chime tone selector (`Dawn`, `Pulse`, `Chime`).
- [x] **Ringing Overlay** with real synthesized chime playback (`AudioService`), **Snooze 9 min**, and **Dismiss** controls.
- [x] **Debian `systemd --user` Wake Launch**: `SystemdAlarmService` automatically writes and arms `~/.config/systemd/user/meridian-clock-alarm.{service,timer}` (`AccuracySec=1s`) to launch `meridian-clock --alarm-wake --alarm-id=<id>` 15 seconds before the next enabled alarm, with `QLocalServer` single-instance guard if already running.

## 3. Timer (`Timer`)
- [x] Quick presets (`1 min`, `5 min`, `10 min`, `25 min Focus`) and custom `HH:MM:SS` countdown creator with validation.
- [x] Multiple concurrent timers with radial SVG/Canvas progress ring, Start/Pause/Restart, `+1:00`, Reset, and Delete controls.
- [x] Completion chime and Ringing Overlay when a countdown reaches `00:00`.

## 4. Stopwatch (`Stopwatch`)
- [x] High-precision monotonic chronometer (`MM:SS.cc` / `HH:MM:SS.cc`) with 60-second circular sweep dial.
- [x] Start/Pause/Resume, Lap, and Reset controls.
- [x] Tabular lap split table showing Lap #, Split, Total, average lap time, and explicit `Fastest` / `Slowest` text markers.

## 5. Settings & About (`Settings`)
- [x] Theme mode (`Light`, `Dark`, `System`).
- [x] Time display switches: 24-hour clock, Show seconds, Show analog dial.
- [x] Default chime selector with working **Preview Sound** button.
- [x] **About ghaṭikāraṁ** tab with version, package ID (`org.example.meridianclock`), cross-platform targets, and MIT license.
