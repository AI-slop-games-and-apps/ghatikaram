import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import MeridianClock

Flickable {
    contentWidth: width
    contentHeight: alarmCol.implicitHeight + 32
    clip: true

    ColumnLayout {
        id: alarmCol
        width: Math.min(parent.width - 32, 820)
        anchors.horizontalCenter: parent.horizontalCenter
        anchors.top: parent.top
        anchors.topMargin: 16
        spacing: 16

        RowLayout {
            Layout.fillWidth: true
            Label {
                text: qsTr("Alarms")
                font.pixelSize: 22
                font.bold: true
                color: MaterialTheme.onSurface
                Layout.fillWidth: true
            }
            Button {
                text: qsTr("Add Alarm")
                highlighted: true
                onClicked: clockEngine.addAlarm(8, 0, qsTr("Daily alarm"), qsTr("Weekdays"))
            }
        }

        Repeater {
            model: clockEngine.alarms
            Rectangle {
                required property var modelData
                required property int index
                Layout.fillWidth: true
                radius: MaterialTheme.radiusCard
                color: MaterialTheme.surfaceContainerLowest
                border.color: MaterialTheme.outlineVariant
                border.width: 1
                implicitHeight: 92

                RowLayout {
                    anchors.fill: parent
                    anchors.margins: 16
                    spacing: 12

                    ColumnLayout {
                        Layout.fillWidth: true
                        spacing: 2
                        Label {
                            text: modelData.timeText
                            font.pixelSize: 26
                            font.bold: true
                            font.family: "monospace"
                            color: modelData.enabled ? MaterialTheme.onSurface : MaterialTheme.onSurfaceVariant
                        }
                        Label {
                            text: modelData.label + " · " + modelData.repeat
                            font.pixelSize: 13
                            color: MaterialTheme.onSurfaceVariant
                            elide: Text.ElideRight
                            Layout.fillWidth: true
                        }
                    }

                    Switch {
                        checked: modelData.enabled
                        onToggled: clockEngine.toggleAlarm(index)
                    }

                    ToolButton {
                        text: qsTr("Delete")
                        onClicked: clockEngine.removeAlarm(index)
                    }
                }
            }
        }
    }
}
