#include "SystemdAlarmService.h"

#include <QCoreApplication>
#include <QDir>
#include <QFile>
#include <QProcess>
#include <QStandardPaths>
#include <QTextStream>

namespace {
constexpr auto kServiceUnitName = "meridian-clock-alarm.service";
constexpr auto kTimerUnitName = "meridian-clock-alarm.timer";
}

SystemdAlarmService::SystemdAlarmService(QObject *parent)
    : QObject(parent)
{
    if (isSupported()) {
        m_statusText = QStringLiteral("Debian systemd user timer ready");
    } else {
        m_statusText = QStringLiteral("In-app alarm scheduling active");
    }
}

void SystemdAlarmService::setEnabled(bool enabled)
{
    m_enabled = enabled;
}

bool SystemdAlarmService::isSupported() const
{
#if defined(Q_OS_LINUX) && !defined(Q_OS_ANDROID)
    return !QStandardPaths::findExecutable(QStringLiteral("systemctl")).isEmpty();
#else
    return false;
#endif
}

QString SystemdAlarmService::statusText() const
{
    return m_statusText;
}

QDateTime SystemdAlarmService::computeWakeLaunchTime(const QDateTime &alarmTime, int leadSeconds)
{
    if (!alarmTime.isValid()) {
        return {};
    }
    const int safeLead = qMax(0, leadSeconds);
    const QDateTime candidate = alarmTime.addSecs(-safeLead);
    const QDateTime soonest = QDateTime::currentDateTime().addSecs(2);
    return candidate < soonest ? soonest : candidate;
}

QString SystemdAlarmService::formatOnCalendar(const QDateTime &dt)
{
    return dt.toString(QStringLiteral("yyyy-MM-dd HH:mm:ss"));
}

QString SystemdAlarmService::renderServiceUnit(const QString &execPath, const QString &alarmId)
{
    QString escapedExec = execPath;
    if (escapedExec.contains(QLatin1Char(' '))) {
        escapedExec = QStringLiteral("\"%1\"").arg(escapedExec);
    }

    QString execLine = QStringLiteral("%1 --alarm-wake").arg(escapedExec);
    if (!alarmId.trimmed().isEmpty()) {
        execLine += QStringLiteral(" --alarm-id=%1").arg(alarmId.trimmed());
    }

    return QStringLiteral(
               "[Unit]\n"
               "Description=Clock (ഘടികാരം) Alarm Wake Launcher\n"
               "After=graphical-session.target\n"
               "\n"
               "[Service]\n"
               "Type=oneshot\n"
               "ExecStart=%1\n")
        .arg(execLine);
}

QString SystemdAlarmService::renderTimerUnit(const QDateTime &launchTime, const QString &alarmLabel)
{
    const QString label = alarmLabel.trimmed().isEmpty() ? QStringLiteral("Alarm") : alarmLabel.trimmed();
    return QStringLiteral(
               "[Unit]\n"
               "Description=Launch Clock (ഘടികാരം) before %1\n"
               "\n"
               "[Timer]\n"
               "OnCalendar=%2\n"
               "AccuracySec=1s\n"
               "Persistent=true\n"
               "Unit=%3\n"
               "\n"
               "[Install]\n"
               "WantedBy=timers.target\n")
        .arg(label, formatOnCalendar(launchTime), QString::fromLatin1(kServiceUnitName));
}

QString SystemdAlarmService::userUnitDir() const
{
    const QString configHome = QStandardPaths::writableLocation(QStandardPaths::GenericConfigLocation);
    return QDir(configHome).filePath(QStringLiteral("systemd/user"));
}

bool SystemdAlarmService::runSystemctlUser(const QStringList &args, QString *errorOut) const
{
#if defined(Q_OS_LINUX) && !defined(Q_OS_ANDROID)
    QProcess proc;
    QStringList fullArgs{QStringLiteral("--user")};
    fullArgs.append(args);
    proc.start(QStringLiteral("systemctl"), fullArgs);
    if (!proc.waitForFinished(4000)) {
        proc.kill();
        if (errorOut) {
            *errorOut = QStringLiteral("systemctl --user timed out");
        }
        return false;
    }
    if (proc.exitStatus() != QProcess::NormalExit || proc.exitCode() != 0) {
        if (errorOut) {
            *errorOut = QString::fromUtf8(proc.readAllStandardError()).trimmed();
        }
        return false;
    }
    return true;
#else
    Q_UNUSED(args);
    if (errorOut) {
        *errorOut = QStringLiteral("systemd user timers are only available on Linux");
    }
    return false;
#endif
}

bool SystemdAlarmService::syncNextAlarm(
    const QDateTime &nextAlarmTime,
    const QString &alarmId,
    const QString &alarmLabel)
{
    if (!nextAlarmTime.isValid()) {
        return clearScheduledAlarm();
    }

    if (!m_enabled || !isSupported()) {
        m_statusText = QStringLiteral("Next alarm scheduled in-app for %1")
                           .arg(nextAlarmTime.toString(QStringLiteral("HH:mm")));
        return false;
    }

    const QDateTime launchTime = computeWakeLaunchTime(nextAlarmTime, kDefaultLeadSeconds);
    const QString dirPath = userUnitDir();
    if (!QDir().mkpath(dirPath)) {
        m_statusText = QStringLiteral("Could not create ~/.config/systemd/user");
        return false;
    }

    QString execPath = QCoreApplication::applicationFilePath();
    if (execPath.isEmpty()) {
        execPath = QStringLiteral("/usr/bin/meridian-clock");
    }

    const QString servicePath = QDir(dirPath).filePath(QString::fromLatin1(kServiceUnitName));
    const QString timerPath = QDir(dirPath).filePath(QString::fromLatin1(kTimerUnitName));

    {
        QFile serviceFile(servicePath);
        if (!serviceFile.open(QIODevice::WriteOnly | QIODevice::Truncate | QIODevice::Text)) {
            m_statusText = QStringLiteral("Failed to write systemd service unit");
            return false;
        }
        QTextStream out(&serviceFile);
        out << renderServiceUnit(execPath, alarmId);
    }

    {
        QFile timerFile(timerPath);
        if (!timerFile.open(QIODevice::WriteOnly | QIODevice::Truncate | QIODevice::Text)) {
            m_statusText = QStringLiteral("Failed to write systemd timer unit");
            return false;
        }
        QTextStream out(&timerFile);
        out << renderTimerUnit(launchTime, alarmLabel);
    }

    QString err;
    if (!runSystemctlUser({QStringLiteral("daemon-reload")}, &err)) {
        m_statusText = err.isEmpty()
            ? QStringLiteral("systemd user session unavailable")
            : QStringLiteral("systemd reload failed: %1").arg(err);
        return false;
    }

    if (!runSystemctlUser({QStringLiteral("enable"), QStringLiteral("--now"), QString::fromLatin1(kTimerUnitName)}, &err)) {
        m_statusText = err.isEmpty()
            ? QStringLiteral("Failed to enable systemd alarm timer")
            : QStringLiteral("systemd enable failed: %1").arg(err);
        return false;
    }

    m_statusText = QStringLiteral("Background launch armed via systemd for %1 (%2s before alarm)")
                       .arg(launchTime.toString(QStringLiteral("HH:mm:ss")))
                       .arg(kDefaultLeadSeconds);
    return true;
}

bool SystemdAlarmService::clearScheduledAlarm()
{
    if (!m_enabled || !isSupported()) {
        m_statusText = QStringLiteral("No background alarm scheduled");
        return true;
    }

    runSystemctlUser({QStringLiteral("disable"), QStringLiteral("--now"), QString::fromLatin1(kTimerUnitName)});

    const QString dirPath = userUnitDir();
    QFile::remove(QDir(dirPath).filePath(QString::fromLatin1(kTimerUnitName)));
    QFile::remove(QDir(dirPath).filePath(QString::fromLatin1(kServiceUnitName)));
    runSystemctlUser({QStringLiteral("daemon-reload")});

    m_statusText = QStringLiteral("No background alarm scheduled");
    return true;
}
