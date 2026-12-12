#include <QCommandLineOption>
#include <QCommandLineParser>
#include <QGuiApplication>
#include <QLocalServer>
#include <QLocalSocket>
#include <QQmlApplicationEngine>
#include <QQmlContext>
#include <QQuickStyle>
#include <QWindow>

#include "ClockEngine.h"

namespace {
constexpr auto kIpcSocketName = "org.example.meridianclock.ipc";
}

int main(int argc, char *argv[])
{
    QGuiApplication app(argc, argv);
    app.setApplicationName(QStringLiteral("Clock (ഘടികാരം)"));
    app.setOrganizationName(QStringLiteral("Meridian"));
    app.setOrganizationDomain(QStringLiteral("org.example.meridianclock"));
    app.setApplicationVersion(QStringLiteral("1.0.0"));

    QCommandLineParser parser;
    parser.setApplicationDescription(QStringLiteral("Clock (ഘടികാരം) — Material 3 World Clock, Alarms, Timers, and Stopwatch"));
    parser.addHelpOption();
    parser.addVersionOption();

    const QCommandLineOption alarmWakeOption(
        QStringLiteral("alarm-wake"),
        QStringLiteral("Launch early from systemd user timer before an upcoming alarm."));
    const QCommandLineOption alarmIdOption(
        QStringLiteral("alarm-id"),
        QStringLiteral("Identifier of the alarm scheduled by systemd."),
        QStringLiteral("id"));
    parser.addOption(alarmWakeOption);
    parser.addOption(alarmIdOption);
    parser.process(app);

    const bool isAlarmWake = parser.isSet(alarmWakeOption);
    const QString wakeAlarmId = parser.value(alarmIdOption);

    // Single-instance IPC guard: if Clock is already open when systemd fires,
    // wake and raise the existing window instead of opening a duplicate window.
    {
        QLocalSocket probe;
        probe.connectToServer(QString::fromLatin1(kIpcSocketName));
        if (probe.waitForConnected(250)) {
            const QByteArray payload = isAlarmWake
                ? QStringLiteral("WAKE:%1\n").arg(wakeAlarmId).toUtf8()
                : QByteArrayLiteral("RAISE\n");
            probe.write(payload);
            probe.flush();
            probe.waitForBytesWritten(250);
            probe.disconnectFromServer();
            return 0;
        }
    }

    QQuickStyle::setStyle(QStringLiteral("Material"));

    ClockEngine clockEngine;

    QLocalServer ipcServer;
    QLocalServer::removeServer(QString::fromLatin1(kIpcSocketName));
    ipcServer.listen(QString::fromLatin1(kIpcSocketName));

    QQmlApplicationEngine engine;
    engine.rootContext()->setContextProperty(QStringLiteral("clockEngine"), &clockEngine);

    QObject::connect(
        &ipcServer,
        &QLocalServer::newConnection,
        &app,
        [&ipcServer, &clockEngine, &app]() {
            while (QLocalSocket *client = ipcServer.nextPendingConnection()) {
                QObject::connect(client, &QLocalSocket::readyRead, client, [client, &clockEngine, &app]() {
                    const QString message = QString::fromUtf8(client->readAll()).trimmed();
                    if (message.startsWith(QStringLiteral("WAKE:"))) {
                        clockEngine.handleAlarmWakeLaunch(message.mid(5));
                    }
                    for (QWindow *w : app.topLevelWindows()) {
                        w->show();
                        w->raise();
                        w->requestActivate();
                    }
                    client->deleteLater();
                });
            }
        });

    QObject::connect(
        &engine,
        &QQmlApplicationEngine::objectCreationFailed,
        &app,
        []() { QCoreApplication::exit(-1); },
        Qt::QueuedConnection);

    engine.loadFromModule(QStringLiteral("MeridianClock"), QStringLiteral("Main"));

    if (isAlarmWake) {
        clockEngine.handleAlarmWakeLaunch(wakeAlarmId);
    }

    return app.exec();
}
