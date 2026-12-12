#!/usr/bin/env bash
set -euo pipefail

ARCH="${1:-$(dpkg --print-architecture)}"
VERSION="1.0.0"
BUILD_DIR="build-debian-${ARCH}"
STAGE_DIR="${BUILD_DIR}/pkg-stage"

cmake -S . -B "${BUILD_DIR}" -G Ninja \
  -DCMAKE_BUILD_TYPE=Release \
  -DCMAKE_INSTALL_PREFIX=/usr

cmake --build "${BUILD_DIR}" --parallel
ctest --test-dir "${BUILD_DIR}" --output-on-failure

rm -rf "${STAGE_DIR}"
mkdir -p "${STAGE_DIR}/DEBIAN"
DESTDIR="${STAGE_DIR}" cmake --install "${BUILD_DIR}"

# Strip static subproject headers/libs if any were installed
rm -rf "${STAGE_DIR}/usr/include" "${STAGE_DIR}/usr/lib"

cat > "${STAGE_DIR}/DEBIAN/control" <<EOF
Package: meridian-clock
Version: ${VERSION}
Section: utils
Priority: optional
Architecture: ${ARCH}
Maintainer: Meridian Clock Contributors <maintainers@example.org>
Depends: libc6, libstdc++6, libqt6core6t64 | libqt6core6, libqt6gui6t64 | libqt6gui6, libqt6qml6, libqt6quick6, libqt6quickcontrols2-6, libqt6network6t64 | libqt6network6, libqt6multimedia6t64 | libqt6multimedia6, qml6-module-qtquick, qml6-module-qtquick-controls, qml6-module-qtquick-layouts, qml6-module-qtquick-templates, qml6-module-qtquick-window
Description: Material 3 Clock application for Debian Linux
 Meridian Clock provides a live analog and digital world clock, alarms,
 countdown timers, and a precision lap stopwatch with Material 3 styling.
EOF

fakeroot dpkg-deb --build "${STAGE_DIR}" "${BUILD_DIR}/meridian-clock_${VERSION}_${ARCH}.deb"
echo "Built ${BUILD_DIR}/meridian-clock_${VERSION}_${ARCH}.deb"
