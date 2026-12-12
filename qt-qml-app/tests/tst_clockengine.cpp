#include <QtTest/QtTest>

#include "ClockEngine.h"
#include "SystemdAlarmService.h"

class TestClockEngine : public QObject
{
    Q_OBJECT

private slots:
    void formatsStopwatchAndCountdown()
    {
        QCOMPARE(ClockEngine::formatStopwatchMs(0), QStringLiteral("00:00.00"));
        QCOMPARE(ClockEngine::formatStopwatchMs(65430), QStringLiteral("01:05.43"));
        QCOMPARE(ClockEngine::formatStopwatchMs(3665090), QStringLiteral("01:01:05.09"));

        QCOMPARE(ClockEngine::formatCountdownSeconds(0), QStringLiteral("00:00"));
        QCOMPARE(ClockEngine::formatCountdownSeconds(61), QStringLiteral("01:01"));
        QCOMPARE(ClockEngine::formatCountdownSeconds(3661), QStringLiteral("01:01:01"));
    }

    void formatsRepeatDaysAndNextOccurrence()
    {
        QCOMPARE(ClockEngine::formatRepeatDays({}), QStringLiteral("Once"));
        QCOMPARE(ClockEngine::formatRepeatDays({1, 2, 3, 4, 5}), QStringLiteral("Weekdays"));
        QCOMPARE(ClockEngine::formatRepeatDays({0, 6}), QStringLiteral("Weekends"));
        QCOMPARE(ClockEngine::formatRepeatDays({0, 1, 2, 3, 4, 5, 6}), QStringLiteral("Every day"));

        const QDateTime fridayMorning(QDate(2026, 5, 15), QTime(8, 0, 0));
        const QVariantMap alarm{
            {QStringLiteral("hour"), 7},
            {QStringLiteral("minute"), 30},
            {QStringLiteral("repeatDays"), QVariantList{1, 2, 3, 4, 5}},
            {QStringLiteral("enabled"), true},
            {QStringLiteral("snoozedUntilMs"), qint64(0)},
        };
        const QDateTime next = ClockEngine::computeNextOccurrence(alarm, fridayMorning);
        QVERIFY(next.isValid());
        // Friday 07:30 passed -> skips Sat/Sun -> Monday May 18 07:30
        QCOMPARE(next.date(), QDate(2026, 5, 18));
        QCOMPARE(next.time(), QTime(7, 30, 0));
    }

    void generatesSystemdWakeUnits15SecondsEarly()
    {
        const QDateTime alarmTime(QDate(2030, 6, 10), QTime(7, 0, 0));
        const QDateTime launchTime = SystemdAlarmService::computeWakeLaunchTime(alarmTime, 15);
        QCOMPARE(launchTime, QDateTime(QDate(2030, 6, 10), QTime(6, 59, 45)));
        QCOMPARE(SystemdAlarmService::formatOnCalendar(launchTime), QStringLiteral("2030-06-10 06:59:45"));

        const QString serviceUnit = SystemdAlarmService::renderServiceUnit(
            QStringLiteral("/usr/bin/meridian-clock"),
            QStringLiteral("alarm-morning"));
        QVERIFY(serviceUnit.contains(QStringLiteral("ExecStart=/usr/bin/meridian-clock --alarm-wake --alarm-id=alarm-morning")));
        QVERIFY(serviceUnit.contains(QStringLiteral("Type=oneshot")));

        const QString timerUnit = SystemdAlarmService::renderTimerUnit(launchTime, QStringLiteral("Morning routine"));
        QVERIFY(timerUnit.contains(QStringLiteral("OnCalendar=2030-06-10 06:59:45")));
        QVERIFY(timerUnit.contains(QStringLiteral("AccuracySec=1s")));
        QVERIFY(timerUnit.contains(QStringLiteral("WantedBy=timers.target")));
    }

    void managesAlarmsRingingAndTimers()
    {
        ClockEngine engine;
        engine.setSystemdSyncEnabled(false);

        const int initialCount = engine.alarms().size();
        engine.addAlarm(8, 15, QStringLiteral("Standup"), QVariantList{1, 3, 5}, QStringLiteral("pulse"));
        QCOMPARE(engine.alarms().size(), initialCount + 1);

        engine.testAlarm(initialCount);
        QCOMPARE(engine.ringing(), true);
        QCOMPARE(engine.ringingTitle(), QStringLiteral("Standup"));
        engine.snoozeRing(9);
        QCOMPARE(engine.ringing(), false);

        engine.setTimerDuration(90, QStringLiteral("Tea"));
        QCOMPARE(engine.timerLabel(), QStringLiteral("Tea"));
        QCOMPARE(engine.timerRunning(), true);
        engine.addMinuteToTimer();
        QVERIFY(engine.timerDisplay().startsWith(QStringLiteral("02:")));
        engine.resetTimer();
        QCOMPARE(engine.timerRunning(), false);
    }
};

QTEST_MAIN(TestClockEngine)
#include "tst_clockengine.moc"
