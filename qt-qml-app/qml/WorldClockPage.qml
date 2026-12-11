import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import MeridianClock

Flickable {
    id: root
    contentWidth: width
    contentHeight: contentCol.implicitHeight + 32
    clip: true

    ColumnLayout {
        id: contentCol
        width: Math.min(parent.width - 32, 980)
        anchors.horizontalCenter: parent.horizontalCenter
        anchors.top: parent.top
        anchors.topMargin: 16
        spacing: 20

        Rectangle {
            Layout.fillWidth: true
            radius: MaterialTheme.radiusHero
            color: MaterialTheme.surfaceContainerLow
            border.color: MaterialTheme.outlineVariant
            border.width: 1
            implicitHeight: heroCol.implicitHeight + 48

            ColumnLayout {
                id: heroCol
                anchors.centerIn: parent
                spacing: 12

                AnalogClockFace {
                    Layout.alignment: Qt.AlignHCenter
                    visible: clockEngine.showAnalogDial
                    hourAngle: clockEngine.hourAngle
                    minuteAngle: clockEngine.minuteAngle
                    secondAngle: clockEngine.secondAngle
                    showSeconds: clockEngine.showSeconds
                }

                RowLayout {
                    Layout.alignment: Qt.AlignHCenter
                    spacing: 4

                    Label {
                        text: clockEngine.currentTimeText
                        font.pixelSize: 48
                        font.bold: true
                        font.family: "monospace"
                        color: MaterialTheme.onSurface
                    }
                    Label {
                        visible: clockEngine.showSeconds
                        text: clockEngine.currentSecondsText
                        font.pixelSize: 24
                        font.family: "monospace"
                        color: MaterialTheme.onSurfaceVariant
                        Layout.alignment: Qt.AlignBaseline
                    }
                    Label {
                        visible: clockEngine.currentPeriodText.length > 0
                        text: clockEngine.currentPeriodText
                        font.pixelSize: 18
                        font.bold: true
                        color: MaterialTheme.primary
                        Layout.alignment: Qt.AlignBaseline
                    }
                }

                Label {
                    Layout.alignment: Qt.AlignHCenter
                    text: clockEngine.currentDateText
                    font.pixelSize: 15
                    color: MaterialTheme.onSurface
                }

                Label {
                    Layout.alignment: Qt.AlignHCenter
                    text: clockEngine.localZoneText
                    font.pixelSize: 13
                    color: MaterialTheme.onSurfaceVariant
                }
            }
        }

        RowLayout {
            Layout.fillWidth: true
            Label {
                text: qsTr("World Clock")
                font.pixelSize: 20
                font.bold: true
                color: MaterialTheme.onSurface
                Layout.fillWidth: true
            }
            Button {
                text: qsTr("Add Paris")
                onClicked: clockEngine.addWorldCity("Paris", "France", "Europe/Paris")
            }
        }

        Repeater {
            model: clockEngine.worldClocks
            Rectangle {
                required property var modelData
                required property int index
                Layout.fillWidth: true
                radius: MaterialTheme.radiusCard
                color: MaterialTheme.surfaceContainerLowest
                border.color: MaterialTheme.outlineVariant
                border.width: 1
                implicitHeight: 74

                RowLayout {
                    anchors.fill: parent
                    anchors.margins: 16
                    spacing: 12

                    ColumnLayout {
                        Layout.fillWidth: true
                        spacing: 2
                        Label {
                            text: modelData.city
                            font.pixelSize: 16
                            font.bold: true
                            color: MaterialTheme.onSurface
                            elide: Text.ElideRight
                            Layout.fillWidth: true
                        }
                        Label {
                            text: modelData.offset + " · " + modelData.country + " · " + (modelData.isDaytime ? qsTr("Day") : qsTr("Night"))
                            font.pixelSize: 12
                            color: MaterialTheme.onSurfaceVariant
                            elide: Text.ElideRight
                            Layout.fillWidth: true
                        }
                    }

                    Label {
                        text: modelData.time
                        font.pixelSize: 22
                        font.bold: true
                        font.family: "monospace"
                        color: MaterialTheme.onSurface
                    }

                    ToolButton {
                        text: qsTr("Remove")
                        onClicked: clockEngine.removeWorldCity(index)
                    }
                }
            }
        }
    }
}
