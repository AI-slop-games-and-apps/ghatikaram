import QtQuick

Canvas {
    id: root
    property string iconName: "clock"
    property color color: "#171D1E"

    width: 22
    height: 22

    onIconNameChanged: requestPaint()
    onColorChanged: requestPaint()
    onWidthChanged: requestPaint()
    onHeightChanged: requestPaint()

    onPaint: {
        var ctx = getContext("2d")
        ctx.reset()
        ctx.strokeStyle = root.color
        ctx.fillStyle = root.color
        ctx.lineWidth = Math.max(1.6, width * 0.085)
        ctx.lineCap = "round"
        ctx.lineJoin = "round"

        var cx = width / 2
        var cy = height / 2
        var r = Math.min(width, height) * 0.38

        if (iconName === "clock") {
            ctx.beginPath()
            ctx.arc(cx, cy, r, 0, Math.PI * 2)
            ctx.stroke()
            ctx.beginPath()
            ctx.moveTo(cx, cy - r * 0.52)
            ctx.lineTo(cx, cy)
            ctx.lineTo(cx + r * 0.42, cy + r * 0.25)
            ctx.stroke()
        } else if (iconName === "alarm") {
            ctx.beginPath()
            ctx.arc(cx, cy + height * 0.04, r * 0.9, 0, Math.PI * 2)
            ctx.stroke()
            ctx.beginPath()
            ctx.moveTo(cx - r * 0.95, cy - r * 0.65)
            ctx.lineTo(cx - r * 0.5, cy - r * 1.0)
            ctx.moveTo(cx + r * 0.95, cy - r * 0.65)
            ctx.lineTo(cx + r * 0.5, cy - r * 1.0)
            ctx.moveTo(cx, cy - r * 0.35)
            ctx.lineTo(cx, cy + height * 0.04)
            ctx.lineTo(cx + r * 0.35, cy + height * 0.2)
            ctx.stroke()
        } else if (iconName === "timer") {
            ctx.beginPath()
            ctx.moveTo(cx - r * 0.7, cy - r * 0.85)
            ctx.lineTo(cx + r * 0.7, cy - r * 0.85)
            ctx.lineTo(cx, cy)
            ctx.lineTo(cx + r * 0.7, cy + r * 0.85)
            ctx.lineTo(cx - r * 0.7, cy + r * 0.85)
            ctx.lineTo(cx, cy)
            ctx.closePath()
            ctx.stroke()
        } else if (iconName === "stopwatch") {
            ctx.beginPath()
            ctx.arc(cx, cy + height * 0.06, r * 0.86, 0, Math.PI * 2)
            ctx.stroke()
            ctx.beginPath()
            ctx.moveTo(cx - r * 0.35, cy - r * 1.02)
            ctx.lineTo(cx + r * 0.35, cy - r * 1.02)
            ctx.moveTo(cx, cy + height * 0.06)
            ctx.lineTo(cx + r * 0.38, cy - r * 0.3)
            ctx.stroke()
        } else if (iconName === "settings") {
            ctx.beginPath()
            ctx.arc(cx, cy, r * 0.35, 0, Math.PI * 2)
            ctx.stroke()
            for (var i = 0; i < 8; i++) {
                var a = (i * Math.PI) / 4
                ctx.beginPath()
                ctx.moveTo(cx + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r * 0.62)
                ctx.lineTo(cx + Math.cos(a) * r * 0.96, cy + Math.sin(a) * r * 0.96)
                ctx.stroke()
            }
        } else if (iconName === "back") {
            ctx.beginPath()
            ctx.moveTo(cx + r * 0.65, cy)
            ctx.lineTo(cx - r * 0.65, cy)
            ctx.moveTo(cx - r * 0.1, cy - r * 0.55)
            ctx.lineTo(cx - r * 0.65, cy)
            ctx.lineTo(cx - r * 0.1, cy + r * 0.55)
            ctx.stroke()
        }
    }
}
