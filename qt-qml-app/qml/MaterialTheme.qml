pragma Singleton
import QtQuick

QtObject {
    property bool dark: false
    property string colorSeed: "deep-teal"

    // Canonical Material 3 tokens mirrored from src/utils/themeSeeds.ts
    readonly property color primary: {
        if (colorSeed === "slate-indigo") return dark ? "#BAC3FF" : "#4355B9"
        if (colorSeed === "pine-sage") return dark ? "#95D5B3" : "#2D6A4F"
        if (colorSeed === "nordic-cobalt") return dark ? "#A7C8FF" : "#245FA6"
        return dark ? "#4FD8EB" : "#006874"
    }
    readonly property color onPrimary: {
        if (colorSeed === "slate-indigo") return dark ? "#08218A" : "#FFFFFF"
        if (colorSeed === "pine-sage") return dark ? "#003825" : "#FFFFFF"
        if (colorSeed === "nordic-cobalt") return dark ? "#003062" : "#FFFFFF"
        return dark ? "#00363D" : "#FFFFFF"
    }
    readonly property color primaryContainer: {
        if (colorSeed === "slate-indigo") return dark ? "#293CA0" : "#DEE0FF"
        if (colorSeed === "pine-sage") return dark ? "#0F5138" : "#B1F1CF"
        if (colorSeed === "nordic-cobalt") return dark ? "#00468A" : "#D5E3FF"
        return dark ? "#004F58" : "#97F0FF"
    }
    readonly property color onPrimaryContainer: {
        if (colorSeed === "slate-indigo") return dark ? "#DEE0FF" : "#00105C"
        if (colorSeed === "pine-sage") return dark ? "#B1F1CF" : "#002114"
        if (colorSeed === "nordic-cobalt") return dark ? "#D5E3FF" : "#001B3C"
        return dark ? "#97F0FF" : "#001F24"
    }

    readonly property color secondary: dark ? "#B1CBD0" : "#4A6267"
    readonly property color onSecondary: dark ? "#1C3438" : "#FFFFFF"
    readonly property color secondaryContainer: {
        if (colorSeed === "slate-indigo") return dark ? "#434559" : "#DFE1F9"
        if (colorSeed === "pine-sage") return dark ? "#364B40" : "#D0E8D9"
        if (colorSeed === "nordic-cobalt") return dark ? "#3D4758" : "#D8E3F8"
        return dark ? "#334B4F" : "#CDE7EC"
    }
    readonly property color onSecondaryContainer: {
        if (colorSeed === "slate-indigo") return dark ? "#DFE1F9" : "#181A2C"
        if (colorSeed === "pine-sage") return dark ? "#D0E8D9" : "#0A1F16"
        if (colorSeed === "nordic-cobalt") return dark ? "#D8E3F8" : "#111C2B"
        return dark ? "#CDE7EC" : "#051F23"
    }

    readonly property color surface: dark ? "#0E1415" : "#F5FAFB"
    readonly property color surfaceContainerLowest: dark ? "#090F10" : "#FFFFFF"
    readonly property color surfaceContainerLow: dark ? "#171D1E" : "#EFF5F6"
    readonly property color surfaceContainer: dark ? "#1B2122" : "#E9EFF0"
    readonly property color surfaceContainerHigh: dark ? "#252B2C" : "#E3E9EA"
    readonly property color surfaceContainerHighest: dark ? "#303637" : "#DEE3E5"

    readonly property color onSurface: dark ? "#DEE3E5" : "#171D1E"
    readonly property color onSurfaceVariant: dark ? "#BFC8CA" : "#3F484A"
    readonly property color outline: dark ? "#899294" : "#6F797A"
    readonly property color outlineVariant: dark ? "#3F484A" : "#BFC8CA"

    readonly property color error: dark ? "#FFB4AB" : "#BA1A1A"
    readonly property color errorContainer: dark ? "#93000A" : "#FFDAD6"
    readonly property color onErrorContainer: dark ? "#FFDAD6" : "#410002"
    readonly property color dialSecond: dark ? "#FF7A6B" : "#C43728"

    readonly property int radiusChip: 12
    readonly property int radiusCard: 16
    readonly property int radiusHero: 24
    readonly property int radiusDialog: 28
}
