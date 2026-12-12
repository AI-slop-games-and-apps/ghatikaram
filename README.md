# ghaṭikāraṁ

Cross-platform Material 3 clock application shipping simultaneously to **Web (GitHub Pages)**, **Debian Linux (`.deb` for `amd64` and `arm64`)**, and **Android (`.apk` for `arm64-v8a` and `armeabi-v7a`)** from a single repository.

## Architecture & Data Flow

Both targets follow the same unidirectional layering so features map file-for-file:

```text
UI (React / Qt QML) -> App Logic (src/utils + hooks / ClockEngine) -> Platform Services (AudioService, StorageService, SystemdAlarmService)
```

- UI components never call browser or OS APIs directly.
- Light and Dark Material 3 tokens (4 selectable color seeds) are mirrored between `src/utils/themeSeeds.ts` and `qt-qml-app/qml/MaterialTheme.qml`.
- On Debian Linux, `SystemdAlarmService` automatically schedules a `systemd --user` timer (`AccuracySec=1s`) 15 seconds before the next enabled alarm so the app launches in time and rings cleanly even if previously closed.
- All timekeeping, world timezone calculations, and alarm/timer chimes run 100% locally.

## Repository Map

```text
.
├── .github/workflows/build.yml   # Unified CI: Web Pages + Debian (.deb) + Android (.apk) + Releases
├── public/meridian-clock-icon.svg
├── src/
│   ├── components/               # Material 3 React views & dialogs
│   ├── hooks/                    # useClockApp state bridge
│   ├── services/                 # AudioService & StorageService
│   └── utils/                    # Pure clock logic + node:test unit tests
├── FEATURES.md                   # Cross-platform screen & behavior checklist
└── qt-qml-app/                   # Self-contained Qt 6 QML + C++20 native app
    ├── CMakeLists.txt
    ├── qtquickcontrols2.conf
    ├── src/                      # main.cpp, logic/ClockEngine, services/{Audio,Storage}Service
    ├── qml/                      # MaterialTheme singleton, VectorIcon, views & Main.qml
    ├── tests/                    # Qt Test unit tests (tst_clockengine.cpp)
    ├── packaging/                # .desktop entry & hicolor SVG icon
    ├── debian/                   # Debian packaging metadata
    ├── android/                  # AndroidManifest.xml, adaptive icons & 5-density PNGs
    └── scripts/                  # build-debian.sh & build-android.sh
```

## Development Commands

### Web
```bash
npm install
npx --yes tsx --test src/utils/*.test.ts
npm run lint
npm run build
```

### Debian Linux (`.deb`)
```bash
cd qt-qml-app
./scripts/build-debian.sh amd64
```

### Android (`.apk`)
```bash
cd qt-qml-app
./scripts/build-android.sh arm64-v8a
```
