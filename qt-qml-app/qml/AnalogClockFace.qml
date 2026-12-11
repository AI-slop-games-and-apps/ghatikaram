import QtQuick
import MeridianClock

Canvas {
    id: dial
    property double hourAngle: 0
    property double minuteAngle: 0
    property double secondAngle: 0
    property bool showSeconds: true

    width: 220
    height: 220

    onHourAngleChanged: requestPaint()
    onMinuteAngleChanged: requestPaint()
    onSecondAngleChanged: requestPaint()
    onShowSecondsChanged: requestPaint()
    onWidthChanged: requestPaint()
    onHeightChanged: requestPaint()

    Connections {
        target: MaterialTheme
        function onDarkChanged() { dial.requestPaint() }
    }

    onPaint: {
        var ctx = getContext("2d")
        ctx.reset()
        var cx = width / 2
        var cy = height / 2
        var r = Math.min(width, height) * 0.46

        ctx.beginPath()
        ctx.arc(cx, cy, r, 0, Math.PI * 2)
        ctx.fillStyle = MaterialTheme.surfaceContainerLowest
        ctx.fill()
        ctx.lineWidth = 2
        ctx.strokeStyle = MaterialTheme.outlineVariant
        ctx.stroke()

        // 12 hour ticks
        for (var i = 0; i < 12; i++) {
            var rad = (i * 30 - 90) * Math.PI / 180
            var cardinal = (i % 3 === 0)
            var inner = r * (cardinal ? 0.80 : 0.86)
            var outer = r * 0.93
            ctx.beginPath()
            ctx.moveTo(cx + Math.cos(rad) * inner, cy + Math.sin(rad) * inner)
            ctx.lineTo(cx + Math.cos(rad) * outer, cy + Math.sin(rad) * outer)
            ctx.strokeStyle = cardinal ? MaterialTheme.primary : MaterialTheme.onSurfaceVariant
            ctx.lineWidth = cardinal ? 3 : 1.8
            ctx.lineCap = "round"
            ctx.stroke()
        }

        function drawHand(angleDeg, lengthRatio, tailRatio, strokeColor, lineWidth) {
            var a = (angleDeg - 90) * Math.PI / 180
            ctx.beginPath()
            ctx.moveTo(cx - Math.cos(a) * r * tailRatio, cy - Math.sin(a) * r * tailRatio)
            ctx.lineTo(cx + Math.cos(a) * r * lengthRatio, cy + Math.sin(a) * r * lengthRatio)
            ctx.strokeStyle = strokeColor
            ctx.lineWidth = lineWidth
            ctx.lineCap = "round"
            ctx.stroke()
        }

        drawHand(hourAngle, 0.48, 0.08, MaterialTheme.onSurface, 5.5)
        drawHand(minuteAngle, 0.72, 0.10, MaterialTheme.primary, 3.8)
        if (showSeconds) {
            drawHand(secondAngle, 0.82, 0.16, MaterialTheme.dialSecond, 1.8)
        }

        ctx.beginPath()
        ctx.arc(cx, cy, 5, 0, Math.PI * 2)
        ctx.fillStyle = MaterialTheme.primary
        ctx.fill()
    }
}
