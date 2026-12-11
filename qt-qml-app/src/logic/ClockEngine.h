#pragma once

#include <QDateTime>
#include <QElapsedTimer>
#include <QObject>
#include <QString>
#include <QTimer>
#include <QVariantList>

#include "AudioService.h"
#include "StorageService.h"

class ClockEngine : public QObject
{
    Q_OBJECT

    Q_PROPERTY(QString currentTimeText READ currentTimeText NOTIFY timeUpdated)
    Q_PROPERTY(QString currentSecondsText READ currentSecondsText NOTIFY timeUpdated)
    Q_PROPERTY(QString currentPeriodText READ currentPeriodText NOTIFY timeUpdated)
    Q_PROPERTY(QString currentDateText READ currentDateText NOTIFY timeUpdated)
    Q_PROPERTY(QString localZoneText READ localZoneText NOTIFY timeUpdated)
    Q_PROPERTY(double hourAngle READ hourAngle NOTIFY timeUpdated)
    Q_PROPERTY(double minuteAngle READ minuteAngle NOTIFY timeUpdated)
    Q_PROPERTY(double secondAngle READ secondAngle NOTIFY timeUpdated)

    Q_PROPERTY(QVariantList worldClocks READ worldClocks NOTIFY worldClocksChanged)
    Q_PROPERTY(QVariantList alarms READ alarms NOTIFY alarmsChanged)

    Q_PROPERTY(QString timerDisplay READ timerDisplay NOTIFY timerChanged)
    Q_PROPERTY(double timerProgress READ timerProgress NOTIFY timerChanged)
    Q_PROPERTY(bool timerRunning READ timerRunning NOTIFY timerChanged)
    Q_PROPERTY(bool timerFinished READ timerFinished NOTIFY timerChanged)
    Q_PROPERTY(QString timerLabel READ timerLabel NOTIFY timerChanged)

    Q_PROPERTY(QString stopwatchDisplay READ stopwatchDisplay NOTIFY stopwatchChanged)
    Q_PROPERTY(bool stopwatchRunning READ stopwatchRunning NOTIFY stopwatchChanged)
    Q_PROPERTY(QVariantList stopwatchLaps READ stopwatchLaps NOTIFY stopwatchChanged)

    Q_PROPERTY(bool followSystemTheme READ followSystemTheme WRITE setFollowSystemTheme NOTIFY settingsChanged)
    Q_PROPERTY(QString colorSeed READ colorSeed WRITE setColorSeed NOTIFY settingsChanged)
    Q_PROPERTY(bool darkTheme READ darkTheme WRITE setDarkTheme NOTIFY settingsChanged)
    Q_PROPERTY(bool use24Hour READ use24Hour WRITE setUse24Hour NOTIFY settingsChanged)
    Q_PROPERTY(bool showSeconds READ showSeconds WRITE setShowSeconds NOTIFY settingsChanged)
    Q_PROPERTY(bool showAnalogDial READ showAnalogDial WRITE setShowAnalogDial NOTIFY settingsChanged)
    Q_PROPERTY(QString defaultTone READ defaultTone WRITE setDefaultTone NOTIFY settingsChanged)

public:
    explicit ClockEngine(QObject *parent = nullptr);

    QString currentTimeText() const;
    QString currentSecondsText() const;
    QString currentPeriodText() const;
    QString currentDateText() const;
    QString localZoneText() const;
    double hourAngle() const;
    double minuteAngle() const;
    double secondAngle() const;

    QVariantList worldClocks() const;
    QVariantList alarms() const;

    QString timerDisplay() const;
    double timerProgress() const;
    bool timerRunning() const;
    bool timerFinished() const;
    QString timerLabel() const;

    QString stopwatchDisplay() const;
    bool stopwatchRunning() const;
    QVariantList stopwatchLaps() const;

    bool followSystemTheme() const;
    void setFollowSystemTheme(bool enabled);
    QString colorSeed() const;
    void setColorSeed(const QString &seed);
    bool darkTheme() const;
    void setDarkTheme(bool enabled);
    bool use24Hour() const;
    void setUse24Hour(bool enabled);
    bool showSeconds() const;
    void setShowSeconds(bool enabled);
    bool showAnalogDial() const;
    void setShowAnalogDial(bool enabled);
    QString defaultTone() const;
    void setDefaultTone(const QString &tone);

    Q_INVOKABLE void addWorldCity(const QString &city, const QString &country, const QString &ianaId);
    Q_INVOKABLE void removeWorldCity(int index);

    Q_INVOKABLE void addAlarm(int hour, int minute, const QString &label, const QString &repeatText);
    Q_INVOKABLE void toggleAlarm(int index);
    Q_INVOKABLE void removeAlarm(int index);
    Q_INVOKABLE void previewSound(const QString &tone);

    Q_INVOKABLE void setTimerDuration(int seconds, const QString &label);
    Q_INVOKABLE void toggleTimer();
    Q_INVOKABLE void resetTimer();
    Q_INVOKABLE void addMinuteToTimer();

    Q_INVOKABLE void toggleStopwatch();
    Q_INVOKABLE void recordLap();
    Q_INVOKABLE void resetStopwatch();

    static QString formatStopwatchMs(qint64 ms);
    static QString formatCountdownSeconds(int totalSeconds);

signals:
    void timeUpdated();
    void worldClocksChanged();
    void alarmsChanged();
    void timerChanged();
    void stopwatchChanged();
    void settingsChanged();

private:
    void onTick();
    void refreshClockSnapshot();
    void persistState();
    void restoreState();

    AudioService m_audioService;
    StorageService m_storageService;
    QTimer m_heartbeat;

    QDateTime m_now;
    QVariantList m_worldCities;
    QVariantList m_alarms;

    QString m_timerLabel{QStringLiteral("Deep Focus")};
    qint64 m_timerTotalMs{1500000};
    qint64 m_timerRemainingMs{1500000};
    bool m_timerRunning{false};
    bool m_timerFinished{false};
    QElapsedTimer m_timerClock;

    bool m_stopwatchRunning{false};
    qint64 m_stopwatchAccumulatedMs{0};
    QElapsedTimer m_stopwatchClock;
    QVariantList m_stopwatchLaps;

    bool m_followSystemTheme{false};
    QString m_colorSeed{QStringLiteral("deep-teal")};
    bool m_darkTheme{false};
    bool m_use24Hour{false};
    bool m_showSeconds{true};
    bool m_showAnalogDial{true};
    QString m_defaultTone{QStringLiteral("dawn")};
};
