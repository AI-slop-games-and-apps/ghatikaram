#pragma once

#include <QDateTime>
#include <QObject>
#include <QString>

class SystemdAlarmService : public QObject
{
    Q_OBJECT

public:
    static constexpr int kDefaultLeadSeconds = 15;

    explicit SystemdAlarmService(QObject *parent = nullptr);

    void setEnabled(bool enabled);
    bool isSupported() const;
    QString statusText() const;

    // Schedules or clears ~/.config/systemd/user/meridian-clock-alarm.{service,timer}
    bool syncNextAlarm(const QDateTime &nextAlarmTime, const QString &alarmId, const QString &alarmLabel);
    bool clearScheduledAlarm();

    static QDateTime computeWakeLaunchTime(const QDateTime &alarmTime, int leadSeconds = kDefaultLeadSeconds);
    static QString formatOnCalendar(const QDateTime &dt);
    static QString renderServiceUnit(const QString &execPath, const QString &alarmId);
    static QString renderTimerUnit(const QDateTime &launchTime, const QString &alarmLabel);

private:
    QString userUnitDir() const;
    bool runSystemctlUser(const QStringList &args, QString *errorOut = nullptr) const;

    bool m_enabled{true};
    QString m_statusText;
};
