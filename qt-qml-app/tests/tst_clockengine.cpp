#include <QtTest/QtTest>

#include "ClockEngine.h"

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

    void managesAlarmsAndTimers()
    {
        ClockEngine engine;
        const int initialCount = engine.alarms().size();
        engine.addAlarm(8, 15, QStringLiteral("Standup"), QStringLiteral("Weekdays"));
        QCOMPARE(engine.alarms().size(), initialCount + 1);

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
