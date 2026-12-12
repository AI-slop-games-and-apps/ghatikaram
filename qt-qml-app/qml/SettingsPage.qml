import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import MeridianClock

Flickable {
    id: root
    signal backRequested()

    property int subTab: 1 // 0: Clock, 1: Appearance, 2: About

    contentWidth: width
    contentHeight: sheet.implicitHeight + 32
    clip: true

    Rectangle {
        id: sheet
        width: Math.min(parent.width - 32, 640)
        anchors.horizontalCenter: parent.horizontalCenter
        anchors.top: parent.top
        anchors.topMargin: 16
        radius: MaterialTheme.radiusHero
        color: MaterialTheme.surfaceContainerLowest
        border.color: MaterialTheme.outlineVariant
        border.width: 1
        implicitHeight: settingsCol.implicitHeight + 48

        ColumnLayout {
            id: settingsCol
            anchors.fill: parent
            anchors.margins: 24
            spacing: 20

            RowLayout {
                Layout.fillWidth: true
                ColumnLayout {
                    Layout.fillWidth: true
                    spacing: 2
                    Label {
                        text: qsTr("Clock Settings")
                        font.pixelSize: 24
                        font.bold: true
                        color: MaterialTheme.onSurface
                    }
                    Label {
                        text: qsTr("Customize clock preferences, theme, sound, and source details")
                        font.pixelSize: 13
                        color: MaterialTheme.onSurfaceVariant
                        wrapMode: Text.WordWrap
                        Layout.fillWidth: true
                    }
                }
                ToolButton {
                    text: "✕"
                    font.pixelSize: 18
                    onClicked: root.backRequested()
                }
            }

            // Segmented Pill Tab Bar: Clock | Appearance | About
            Rectangle {
                Layout.fillWidth: true
                implicitHeight: 46
                radius: 23
                color: MaterialTheme.surfaceContainerLowest
                border.color: MaterialTheme.outlineVariant
                border.width: 1

                RowLayout {
                    anchors.fill: parent
                    anchors.margins: 4
                    spacing: 4

                    Repeater {
                        model: [qsTr("Clock"), qsTr("Appearance"), qsTr("About")]
                        Rectangle {
                            required property string modelData
                            required property int index
                            Layout.fillWidth: true
                            Layout.fillHeight: true
                            radius: 19
                            color: root.subTab === index ? MaterialTheme.secondaryContainer : "transparent"

                            Label {
                                anchors.centerIn: parent
                                text: modelData
                                font.pixelSize: 14
                                font.bold: root.subTab === index
                                color: root.subTab === index ? MaterialTheme.onSecondaryContainer : MaterialTheme.onSurfaceVariant
                            }

                            MouseArea {
                                anchors.fill: parent
                                onClicked: root.subTab = index
                            }
                        }
                    }
                }
            }

            // SubTab 0: Clock Preferences
            ColumnLayout {
                visible: root.subTab === 0
                Layout.fillWidth: true
                spacing: 12

                Repeater {
                    model: [
                        { title: qsTr("24-Hour Clock"), desc: qsTr("Display local time, world cities, and alarms in 24-hour format"), key: "use24Hour" },
                        { title: qsTr("Show Seconds"), desc: qsTr("Display live seconds on the digital readout and analog sweep hand"), key: "showSeconds" },
                        { title: qsTr("Show Analog Dial"), desc: qsTr("Pair the digital readout with the analog clock face"), key: "showAnalogDial" }
                    ]
                    Rectangle {
                        required property var modelData
                        Layout.fillWidth: true
                        radius: MaterialTheme.radiusCard
                        color: MaterialTheme.surfaceContainerLow
                        implicitHeight: prefRow.implicitHeight + 28

                        RowLayout {
                            id: prefRow
                            anchors.fill: parent
                            anchors.margins: 16
                            spacing: 12
                            ColumnLayout {
                                Layout.fillWidth: true
                                spacing: 2
                                Label { text: modelData.title; font.bold: true; font.pixelSize: 14; color: MaterialTheme.onSurface }
                                Label { text: modelData.desc; font.pixelSize: 12; color: MaterialTheme.onSurfaceVariant; wrapMode: Text.WordWrap; Layout.fillWidth: true }
                            }
                            Switch {
                                checked: modelData.key === "use24Hour" ? clockEngine.use24Hour : (modelData.key === "showSeconds" ? clockEngine.showSeconds : clockEngine.showAnalogDial)
                                onToggled: {
                                    if (modelData.key === "use24Hour") clockEngine.use24Hour = checked
                                    else if (modelData.key === "showSeconds") clockEngine.showSeconds = checked
                                    else clockEngine.showAnalogDial = checked
                                }
                            }
                        }
                    }
                }
            }

            // SubTab 1: Appearance (Follow System, 2x2 Material 3 Color Seed, Dark Theme)
            ColumnLayout {
                visible: root.subTab === 1
                Layout.fillWidth: true
                spacing: 18

                Rectangle {
                    Layout.fillWidth: true
                    radius: MaterialTheme.radiusCard
                    color: MaterialTheme.surfaceContainerLow
                    implicitHeight: sysRow.implicitHeight + 28

                    RowLayout {
                        id: sysRow
                        anchors.fill: parent
                        anchors.margins: 16
                        spacing: 12
                        ColumnLayout {
                            Layout.fillWidth: true
                            spacing: 2
                            Label { text: qsTr("Follow System Theme & Accent"); font.bold: true; font.pixelSize: 14; color: MaterialTheme.onSurface }
                            Label { text: qsTr("Uses Debian (xdg-desktop-portal) or Android (Material You) theme & accent palette"); font.pixelSize: 12; color: MaterialTheme.onSurfaceVariant; wrapMode: Text.WordWrap; Layout.fillWidth: true }
                        }
                        Switch {
                            checked: clockEngine.followSystemTheme
                            onToggled: clockEngine.followSystemTheme = checked
                        }
                    }
                }

                ColumnLayout {
                    Layout.fillWidth: true
                    spacing: 10
                    Label {
                        text: qsTr("Material 3 Color Seed")
                        font.bold: true
                        font.pixelSize: 14
                        color: MaterialTheme.onSurface
                    }

                    GridLayout {
                        Layout.fillWidth: true
                        columns: 2
                        columnSpacing: 12
                        rowSpacing: 12

                        Repeater {
                            model: [
                                { id: "deep-teal", label: qsTr("Deep Teal"), swatch: "#006874" },
                                { id: "slate-indigo", label: qsTr("Slate Indigo"), swatch: "#4355B9" },
                                { id: "pine-sage", label: qsTr("Pine Sage"), swatch: "#2D6A4F" },
                                { id: "nordic-cobalt", label: qsTr("Nordic Cobalt"), swatch: "#245FA6" }
                            ]
                            Rectangle {
                                required property var modelData
                                Layout.fillWidth: true
                                implicitHeight: 50
                                radius: MaterialTheme.radiusCard
                                readonly property bool selected: clockEngine.colorSeed === modelData.id
                                color: selected ? MaterialTheme.secondaryContainer : MaterialTheme.surfaceContainerLow

                                RowLayout {
                                    anchors.fill: parent
                                    anchors.leftMargin: 16
                                    anchors.rightMargin: 16
                                    spacing: 12
                                    Rectangle {
                                        width: 16
                                        height: 16
                                        radius: 8
                                        color: modelData.swatch
                                    }
                                    Label {
                                        text: modelData.label
                                        font.pixelSize: 14
                                        font.bold: selected
                                        color: selected ? MaterialTheme.onSecondaryContainer : MaterialTheme.onSurface
                                        Layout.fillWidth: true
                                    }
                                }

                                MouseArea {
                                    anchors.fill: parent
                                    onClicked: {
                                        clockEngine.colorSeed = modelData.id
                                        MaterialTheme.colorSeed = modelData.id
                                    }
                                }
                            }
                        }
                    }
                }

                Rectangle {
                    Layout.fillWidth: true
                    radius: MaterialTheme.radiusCard
                    color: MaterialTheme.surfaceContainerLow
                    implicitHeight: darkRow.implicitHeight + 28

                    RowLayout {
                        id: darkRow
                        anchors.fill: parent
                        anchors.margins: 16
                        spacing: 12
                        ColumnLayout {
                            Layout.fillWidth: true
                            spacing: 2
                            Label { text: qsTr("Dark Theme"); font.bold: true; font.pixelSize: 14; color: MaterialTheme.onSurface }
                            Label { text: qsTr("Updates MaterialTheme.qml default appearance"); font.pixelSize: 12; color: MaterialTheme.onSurfaceVariant; wrapMode: Text.WordWrap; Layout.fillWidth: true }
                        }
                        Switch {
                            checked: !clockEngine.followSystemTheme && clockEngine.darkTheme
                            onToggled: {
                                clockEngine.darkTheme = checked
                                MaterialTheme.dark = checked
                            }
                        }
                    }
                }
            }

            // SubTab 2: About
            ColumnLayout {
                visible: root.subTab === 2
                Layout.fillWidth: true
                spacing: 12

                Rectangle {
                    Layout.fillWidth: true
                    radius: MaterialTheme.radiusCard
                    color: MaterialTheme.surfaceContainerLow
                    implicitHeight: aboutInfo.implicitHeight + 28
                    ColumnLayout {
                        id: aboutInfo
                        anchors.fill: parent
                        anchors.margins: 16
                        spacing: 6
                        Label { text: qsTr("Clock (ഘടികാരം)"); font.bold: true; font.pixelSize: 15; color: MaterialTheme.onSurface }
                        Label { text: qsTr("Version 1.0.0 · Package ID: org.example.meridianclock · MIT License"); font.pixelSize: 12; color: MaterialTheme.onSurfaceVariant; wrapMode: Text.WordWrap; Layout.fillWidth: true }
                        Label { text: qsTr("Cross-platform Material 3 clock sharing design tokens and logic across Web, Debian Linux (.deb), and Android (.apk)."); font.pixelSize: 13; color: MaterialTheme.onSurfaceVariant; wrapMode: Text.WordWrap; Layout.fillWidth: true }
                    }
                }
            }
        }
    }
}
