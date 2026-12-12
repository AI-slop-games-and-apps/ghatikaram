import QtQuick
import QtQuick.Controls
import QtQuick.Controls.Material
import QtQuick.Layouts
import MeridianClock

ApplicationWindow {
    id: window
    width: 1080
    height: 760
    minimumWidth: 360
    minimumHeight: 600
    visible: true
    title: qsTr("Clock (ഘടികാരം)")
    color: MaterialTheme.surface

    Material.theme: MaterialTheme.dark ? Material.Dark : Material.Light
    Material.primary: MaterialTheme.primary
    Material.accent: MaterialTheme.primary

    property int currentTab: 0
    property bool showingSettings: false
    readonly property bool compactMode: width < 720

    Component.onCompleted: {
        MaterialTheme.dark = clockEngine.darkTheme
        MaterialTheme.colorSeed = clockEngine.colorSeed
    }

    Connections {
        target: clockEngine
        function onAlarmWakeRequested() {
            window.showingSettings = false
            window.currentTab = 1
            window.raise()
            window.requestActivate()
        }
    }

    header: ToolBar {
        height: 58
        background: Rectangle {
            color: MaterialTheme.surface
            Rectangle {
                anchors.left: parent.left
                anchors.right: parent.right
                anchors.bottom: parent.bottom
                height: 1
                color: MaterialTheme.outlineVariant
            }
        }

        RowLayout {
            anchors.fill: parent
            anchors.leftMargin: 16
            anchors.rightMargin: 16
            spacing: 16

            Label {
                text: qsTr("Clock (ഘടികാരം)")
                font.pixelSize: 18
                font.bold: true
                color: MaterialTheme.onSurface
            }

            RowLayout {
                visible: !window.compactMode
                Layout.alignment: Qt.AlignHCenter
                Layout.fillWidth: true
                spacing: 8

                Item { Layout.fillWidth: true }
                Repeater {
                    model: [qsTr("Clock"), qsTr("Alarm"), qsTr("Timer"), qsTr("Stopwatch")]
                    TabButton {
                        required property string modelData
                        required property int index
                        text: modelData
                        checked: !window.showingSettings && window.currentTab === index
                        onClicked: {
                            window.showingSettings = false
                            window.currentTab = index
                        }
                    }
                }
                Item { Layout.fillWidth: true }
            }

            Item {
                visible: window.compactMode
                Layout.fillWidth: true
            }

            ToolButton {
                onClicked: window.showingSettings = !window.showingSettings
                contentItem: RowLayout {
                    spacing: 6
                    VectorIcon {
                        iconName: window.showingSettings ? "back" : "settings"
                        color: MaterialTheme.primary
                        width: 20
                        height: 20
                    }
                    Label {
                        visible: !window.compactMode
                        text: window.showingSettings ? qsTr("Back") : qsTr("Settings")
                        color: MaterialTheme.primary
                        font.bold: true
                    }
                }
            }
        }
    }

    StackLayout {
        anchors.fill: parent
        currentIndex: window.showingSettings ? 4 : window.currentTab

        WorldClockPage {}
        AlarmPage {}
        TimerPage {}
        StopwatchPage {}
        SettingsPage {
            onBackRequested: window.showingSettings = false
        }
    }

    footer: Rectangle {
        visible: window.compactMode
        height: window.compactMode ? 64 : 0
        color: MaterialTheme.surfaceContainerLow

        Rectangle {
            anchors.left: parent.left
            anchors.right: parent.right
            anchors.top: parent.top
            height: 1
            color: MaterialTheme.outlineVariant
        }

        RowLayout {
            anchors.fill: parent
            spacing: 0

            Repeater {
                model: [
                    { label: qsTr("Clock"), icon: "clock" },
                    { label: qsTr("Alarm"), icon: "alarm" },
                    { label: qsTr("Timer"), icon: "timer" },
                    { label: qsTr("Stopwatch"), icon: "stopwatch" }
                ]
                Item {
                    required property var modelData
                    required property int index
                    Layout.fillWidth: true
                    Layout.fillHeight: true

                    readonly property bool active: !window.showingSettings && window.currentTab === index

                    MouseArea {
                        anchors.fill: parent
                        onClicked: {
                            window.showingSettings = false
                            window.currentTab = index
                        }
                    }

                    ColumnLayout {
                        anchors.centerIn: parent
                        spacing: 3

                        Rectangle {
                            Layout.alignment: Qt.AlignHCenter
                            width: 52
                            height: 28
                            radius: 14
                            color: active ? MaterialTheme.secondaryContainer : "transparent"

                            VectorIcon {
                                anchors.centerIn: parent
                                iconName: modelData.icon
                                color: active ? MaterialTheme.onSecondaryContainer : MaterialTheme.onSurfaceVariant
                                width: 18
                                height: 18
                            }
                        }

                        Label {
                            Layout.alignment: Qt.AlignHCenter
                            text: modelData.label
                            font.pixelSize: 11
                            font.bold: active
                            color: active ? MaterialTheme.onSurface : MaterialTheme.onSurfaceVariant
                        }
                    }
                }
            }
        }
    }

    // Modal Ringing Overlay for Alarms & Timers
    Popup {
        id: ringOverlay
        visible: clockEngine.ringing
        modal: true
        focus: true
        closePolicy: Popup.NoAutoClose
        anchors.centerIn: Overlay.overlay
        width: Math.min(window.width - 32, 420)
        padding: 24

        background: Rectangle {
            radius: MaterialTheme.radiusDialog
            color: MaterialTheme.surfaceContainerLowest
            border.color: MaterialTheme.outlineVariant
            border.width: 1
        }

        ColumnLayout {
            anchors.fill: parent
            spacing: 12

            Rectangle {
                Layout.alignment: Qt.AlignHCenter
                width: 56
                height: 56
                radius: 16
                color: MaterialTheme.primaryContainer

                VectorIcon {
                    anchors.centerIn: parent
                    iconName: "alarm"
                    color: MaterialTheme.onPrimaryContainer
                    width: 28
                    height: 28
                }
            }

            Label {
                Layout.alignment: Qt.AlignHCenter
                text: clockEngine.ringingKind === "alarm" ? qsTr("Alarm Ringing") : qsTr("Timer Complete")
                font.pixelSize: 13
                font.bold: true
                color: MaterialTheme.primary
            }

            Label {
                Layout.alignment: Qt.AlignHCenter
                text: clockEngine.ringingTitle
                font.pixelSize: 22
                font.bold: true
                color: MaterialTheme.onSurface
            }

            Label {
                Layout.alignment: Qt.AlignHCenter
                text: clockEngine.ringingSubtitle
                font.pixelSize: 15
                font.family: "monospace"
                color: MaterialTheme.onSurfaceVariant
            }

            RowLayout {
                Layout.fillWidth: true
                Layout.topMargin: 12
                spacing: 12

                Button {
                    visible: clockEngine.ringingKind === "alarm"
                    Layout.fillWidth: true
                    text: qsTr("Snooze 9 min")
                    onClicked: clockEngine.snoozeRing(9)
                }

                Button {
                    Layout.fillWidth: true
                    highlighted: true
                    text: qsTr("Dismiss")
                    onClicked: clockEngine.dismissRing()
                }
            }
        }
    }
}
