import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import MeridianClock

Flickable {
    id: root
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
            ColumnLayout {
                Layout.fillWidth: true
                spacing: 2
                Label {
                    text: qsTr("Alarms")
                    font.pixelSize: 22
                    font.bold: true
                    color: MaterialTheme.onSurface
                }
                Label {
                    text: clockEngine.nextAlarmSummary
                    font.pixelSize: 13
                    color: MaterialTheme.onSurfaceVariant
                    wrapMode: Text.WordWrap
                    Layout.fillWidth: true
                }
                Label {
                    text: clockEngine.systemdAlarmStatus
                    font.pixelSize: 12
                    color: MaterialTheme.primary
                    wrapMode: Text.WordWrap
                    Layout.fillWidth: true
                }
            }
            Button {
                text: qsTr("Add Alarm")
                highlighted: true
                onClicked: addAlarmDialog.open()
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
                implicitHeight: cardCol.implicitHeight + 32

                ColumnLayout {
                    id: cardCol
                    anchors.fill: parent
                    anchors.margins: 16
                    spacing: 10

                    RowLayout {
                        Layout.fillWidth: true
                        spacing: 12

                        ColumnLayout {
                            Layout.fillWidth: true
                            spacing: 2
                            Label {
                                text: modelData.timeText
                                font.pixelSize: 28
                                font.bold: true
                                font.family: "monospace"
                                color: modelData.enabled ? MaterialTheme.onSurface : MaterialTheme.onSurfaceVariant
                            }
                            Label {
                                text: modelData.label + " · " + modelData.repeat + " · " + modelData.tone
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
                    }

                    RowLayout {
                        Layout.fillWidth: true
                        Item { Layout.fillWidth: true }
                        ToolButton {
                            text: qsTr("Test")
                            onClicked: clockEngine.testAlarm(index)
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

    Dialog {
        id: addAlarmDialog
        title: qsTr("New Alarm")
        modal: true
        anchors.centerIn: Overlay.overlay
        width: Math.min(root.width - 32, 420)
        standardButtons: Dialog.Cancel | Dialog.Save

        property var selectedDays: [1, 2, 3, 4, 5]

        onAccepted: {
            clockEngine.addAlarm(
                hourSpin.value,
                minuteSpin.value,
                labelField.text,
                addAlarmDialog.selectedDays,
                toneBox.currentText.toLowerCase()
            )
            labelField.text = ""
        }

        ColumnLayout {
            anchors.fill: parent
            spacing: 14

            RowLayout {
                Layout.fillWidth: true
                spacing: 12
                ColumnLayout {
                    Layout.fillWidth: true
                    Label { text: qsTr("Hour (0-23)"); font.pixelSize: 12; color: MaterialTheme.onSurfaceVariant }
                    SpinBox { id: hourSpin; from: 0; to: 23; value: 7; editable: true; Layout.fillWidth: true }
                }
                ColumnLayout {
                    Layout.fillWidth: true
                    Label { text: qsTr("Minute (0-59)"); font.pixelSize: 12; color: MaterialTheme.onSurfaceVariant }
                    SpinBox { id: minuteSpin; from: 0; to: 59; value: 30; editable: true; Layout.fillWidth: true }
                }
            }

            TextField {
                id: labelField
                Layout.fillWidth: true
                placeholderText: qsTr("Alarm label (e.g. Morning routine)")
            }

            ColumnLayout {
                Layout.fillWidth: true
                spacing: 6
                Label { text: qsTr("Repeat days"); font.pixelSize: 12; color: MaterialTheme.onSurfaceVariant }
                RowLayout {
                    Layout.fillWidth: true
                    spacing: 4
                    Repeater {
                        model: ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]
                        Button {
                            required property string modelData
                            required property int index
                            Layout.fillWidth: true
                            text: modelData
                            checkable: true
                            checked: addAlarmDialog.selectedDays.indexOf(index) !== -1
                            onClicked: {
                                var next = addAlarmDialog.selectedDays.slice()
                                var pos = next.indexOf(index)
                                if (pos >= 0) next.splice(pos, 1)
                                else next.push(index)
                                addAlarmDialog.selectedDays = next
                            }
                        }
                    }
                }
            }

            RowLayout {
                Layout.fillWidth: true
                Label { text: qsTr("Chime tone"); font.pixelSize: 13; color: MaterialTheme.onSurfaceVariant; Layout.fillWidth: true }
                ComboBox {
                    id: toneBox
                    model: ["Dawn", "Pulse", "Chime"]
                }
            }
        }
    }
}
