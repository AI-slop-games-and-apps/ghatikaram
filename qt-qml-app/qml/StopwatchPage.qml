import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import MeridianClock

Flickable {
    contentWidth: width
    contentHeight: swCol.implicitHeight + 32
    clip: true

    ColumnLayout {
        id: swCol
        width: Math.min(parent.width - 32, 760)
        anchors.horizontalCenter: parent.horizontalCenter
        anchors.top: parent.top
        anchors.topMargin: 16
        spacing: 20

        Label {
            text: qsTr("Stopwatch")
            font.pixelSize: 22
            font.bold: true
            color: MaterialTheme.onSurface
        }

        Rectangle {
            Layout.fillWidth: true
            radius: MaterialTheme.radiusHero
            color: MaterialTheme.surfaceContainerLow
            border.color: MaterialTheme.outlineVariant
            border.width: 1
            implicitHeight: swInner.implicitHeight + 48

            ColumnLayout {
                id: swInner
                anchors.centerIn: parent
                spacing: 18

                Label {
                    Layout.alignment: Qt.AlignHCenter
                    text: clockEngine.stopwatchDisplay
                    font.pixelSize: 48
                    font.bold: true
                    font.family: "monospace"
                    color: MaterialTheme.onSurface
                }

                RowLayout {
                    Layout.alignment: Qt.AlignHCenter
                    spacing: 12
                    Button {
                        text: qsTr("Reset")
                        onClicked: clockEngine.resetStopwatch()
                    }
                    Button {
                        highlighted: true
                        text: clockEngine.stopwatchRunning ? qsTr("Pause") : qsTr("Start")
                        onClicked: clockEngine.toggleStopwatch()
                    }
                    Button {
                        text: qsTr("Lap")
                        onClicked: clockEngine.recordLap()
                    }
                }
            }
        }

        Repeater {
            model: clockEngine.stopwatchLaps
            Rectangle {
                required property var modelData
                Layout.fillWidth: true
                radius: MaterialTheme.radiusChip
                color: MaterialTheme.surfaceContainerLowest
                border.color: MaterialTheme.outlineVariant
                border.width: 1
                implicitHeight: 52

                RowLayout {
                    anchors.fill: parent
                    anchors.leftMargin: 16
                    anchors.rightMargin: 16

                    Label {
                        text: qsTr("Lap %1").arg(modelData.lapNumber)
                        font.bold: true
                        color: MaterialTheme.onSurface
                        Layout.fillWidth: true
                    }
                    Label {
                        text: modelData.splitText
                        font.family: "monospace"
                        color: MaterialTheme.onSurface
                    }
                    Label {
                        text: modelData.totalText
                        font.family: "monospace"
                        color: MaterialTheme.onSurfaceVariant
                        Layout.leftMargin: 16
                    }
                }
            }
        }
    }
}
