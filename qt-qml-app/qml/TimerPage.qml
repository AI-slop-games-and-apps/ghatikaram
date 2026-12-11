import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import MeridianClock

Flickable {
    contentWidth: width
    contentHeight: timerCol.implicitHeight + 32
    clip: true

    ColumnLayout {
        id: timerCol
        width: Math.min(parent.width - 32, 760)
        anchors.horizontalCenter: parent.horizontalCenter
        anchors.top: parent.top
        anchors.topMargin: 16
        spacing: 20

        Label {
            text: qsTr("Timer")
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
            implicitHeight: activeCol.implicitHeight + 48

            ColumnLayout {
                id: activeCol
                anchors.centerIn: parent
                spacing: 14

                Label {
                    Layout.alignment: Qt.AlignHCenter
                    text: clockEngine.timerLabel
                    font.pixelSize: 16
                    font.bold: true
                    color: MaterialTheme.onSurfaceVariant
                }

                Label {
                    Layout.alignment: Qt.AlignHCenter
                    text: clockEngine.timerDisplay
                    font.pixelSize: 52
                    font.bold: true
                    font.family: "monospace"
                    color: clockEngine.timerFinished ? MaterialTheme.error : MaterialTheme.onSurface
                }

                ProgressBar {
                    Layout.preferredWidth: 240
                    Layout.alignment: Qt.AlignHCenter
                    from: 0
                    to: 1
                    value: clockEngine.timerProgress
                }

                RowLayout {
                    Layout.alignment: Qt.AlignHCenter
                    spacing: 10
                    Button {
                        highlighted: true
                        text: clockEngine.timerRunning ? qsTr("Pause") : (clockEngine.timerFinished ? qsTr("Restart") : qsTr("Start"))
                        onClicked: clockEngine.toggleTimer()
                    }
                    Button {
                        text: qsTr("+1:00")
                        onClicked: clockEngine.addMinuteToTimer()
                    }
                    Button {
                        text: qsTr("Reset")
                        onClicked: clockEngine.resetTimer()
                    }
                }
            }
        }

        GridLayout {
            Layout.fillWidth: true
            columns: width < 480 ? 2 : 4
            columnSpacing: 10
            rowSpacing: 10

            Button {
                Layout.fillWidth: true
                text: qsTr("1 min")
                onClicked: clockEngine.setTimerDuration(60, qsTr("1 min"))
            }
            Button {
                Layout.fillWidth: true
                text: qsTr("5 min")
                onClicked: clockEngine.setTimerDuration(300, qsTr("5 min"))
            }
            Button {
                Layout.fillWidth: true
                text: qsTr("10 min")
                onClicked: clockEngine.setTimerDuration(600, qsTr("10 min"))
            }
            Button {
                Layout.fillWidth: true
                text: qsTr("25 min Focus")
                onClicked: clockEngine.setTimerDuration(1500, qsTr("25 min Focus"))
            }
        }
    }
}
