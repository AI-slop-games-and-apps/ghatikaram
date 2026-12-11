#include "ClockEngine.h"

#include <QJsonArray>
#include <QJsonObject>
#include <QTimeZone>
#include <QVariantMap>

ClockEngine::ClockEngine(QObject *parent)
    : QObject(parent)
    , m_audioService(this)
    , m_storageService(this)
    , m_now(QDateTime::currentDateTime())
{
    m_worldCities = {
        QVariantMap{{QStringLiteral("city"), QStringLiteral("London")}, {QStringLiteral("country"), QStringLiteral("United Kingdom")}, {QStringLiteral("iana"), QStringLiteral("Europe/London")}},
        QVariantMap{{QStringLiteral("city"), QStringLiteral("Tokyo")}, {QStringLiteral("country"), QStringLiteral("Japan")}, {QStringLiteral("iana"), QStringLiteral("Asia/Tokyo")}},
        QVariantMap{{QStringLiteral("city"), QStringLiteral("New York")}, {QStringLiteral("country"), QStringLiteral("United States")}, {QStringLiteral("iana"), QStringLiteral("America/New_York")}},
        QVariantMap{{QStringLiteral("city"), QStringLiteral("Sydney")}, {QStringLiteral("country"), QStringLiteral("Australia")}, {QStringLiteral("iana"), QStringLiteral("Australia/Sydney")}},
    };

    m_alarms = {
        QVariantMap{
            {QStringLiteral("hour"), 7},
            {QStringLiteral("minute"), 0},
            {QStringLiteral("label"), QStringLiteral("Morning routine")},
            {QStringLiteral("repeat"), QStringLiteral("Weekdays")},
            {QStringLiteral("enabled"), true},
        },
        QVariantMap{
            {QStringLiteral("hour"), 22},
            {QStringLiteral("minute"), 30},
            {QStringLiteral("label"), QStringLiteral("Wind down")},
            {QStringLiteral("repeat"), QStringLiteral("Every day")},
            {QStringLiteral("enabled"), false},
        },
    };

    restoreState();

    connect(&m_heartbeat, &QTimer::timeout, this, &ClockEngine::onTick);
    m_heartbeat.start(100);
}

QString ClockEngine::currentTimeText() const
{
    const QTime t = m_now.time();
    if (m_use24Hour) {
        return t.toString(QStringLiteral("HH:mm"));
    }
    const int h12 = (t.hour() % 12 == 0) ? 12 : (t.hour() % 12);
    return QStringLiteral("%1:%2").arg(h12).arg(t.minute(), 2, 10, QLatin1Char('0'));
}

QString ClockEngine::currentSecondsText() const
{
    return QStringLiteral(":%1").arg(m_now.time().second(), 2, 10, QLatin1Char('0'));
}

QString ClockEngine::currentPeriodText() const
{
    if (m_use24Hour) {
        return {};
    }
    return m_now.time().hour() >= 12 ? QStringLiteral("PM") : QStringLiteral("AM");
}

QString ClockEngine::currentDateText() const
{
    return m_now.date().toString(QStringLiteral("dddd, MMMM d, yyyy"));
}

QString ClockEngine::localZoneText() const
{
    const QTimeZone tz = m_now.timeZone();
    const int offsetHours = m_now.offsetFromUtc() / 3600;
    const QString sign = offsetHours >= 0 ? QStringLiteral("+") : QStringLiteral("");
    return QStringLiteral("%1 · UTC%2%3")
        .arg(QString::fromUtf8(tz.id()).replace(QLatin1Char('_'), QLatin1Char(' ')))
        .arg(sign)
        .arg(offsetHours);
}

double ClockEngine::hourAngle() const
{
    const QTime t = m_now.time();
    return ((t.hour() % 12) + t.minute() / 60.0 + t.second() / 3600.0) * 30.0;
}

double ClockEngine::minuteAngle() const
{
    const QTime t = m_now.time();
    return (t.minute() + t.second() / 60.0) * 6.0;
}

double ClockEngine::secondAngle() const
{
    const QTime t = m_now.time();
    return (t.second() + t.msec() / 1000.0) * 6.0;
}

QVariantList ClockEngine::worldClocks() const
{
    QVariantList result;
    const QDateTime utcNow = m_now.toUTC();
    const int localOffsetSec = m_now.offsetFromUtc();

    for (const QVariant &entry : m_worldCities) {
        const QVariantMap cityMap = entry.toMap();
        const QByteArray ianaId = cityMap.value(QStringLiteral("iana")).toString().toUtf8();
        const QTimeZone tz(ianaId);
        const QDateTime zoned = tz.isValid() ? utcNow.toTimeZone(tz) : m_now;
        const int diffHours = (zoned.offsetFromUtc() - localOffsetSec) / 3600;
        const QString offsetLabel = diffHours == 0
            ? QStringLiteral("Same time")
            : QStringLiteral("%1%2 hr").arg(diffHours > 0 ? QStringLiteral("+") : QStringLiteral("")).arg(diffHours);

        const int hour24 = zoned.time().hour();
        QString timeStr;
        if (m_use24Hour) {
            timeStr = zoned.time().toString(QStringLiteral("HH:mm"));
        } else {
            const int h12 = (hour24 % 12 == 0) ? 12 : (hour24 % 12);
            timeStr = QStringLiteral("%1:%2 %3")
                .arg(h12)
                .arg(zoned.time().minute(), 2, 10, QLatin1Char('0'))
                .arg(hour24 >= 12 ? QStringLiteral("PM") : QStringLiteral("AM"));
        }

        result.append(QVariantMap{
            {QStringLiteral("city"), cityMap.value(QStringLiteral("city"))},
            {QStringLiteral("country"), cityMap.value(QStringLiteral("country"))},
            {QStringLiteral("time"), timeStr},
            {QStringLiteral("offset"), offsetLabel},
            {QStringLiteral("isDaytime"), hour24 >= 6 && hour24 < 19},
        });
    }
    return result;
}

QVariantList ClockEngine::alarms() const
{
    QVariantList formatted;
    for (const QVariant &entry : m_alarms) {
        QVariantMap map = entry.toMap();
        const int hour = map.value(QStringLiteral("hour")).toInt();
        const int minute = map.value(QStringLiteral("minute")).toInt();
        if (m_use24Hour) {
            map.insert(QStringLiteral("timeText"),
                       QStringLiteral("%1:%2").arg(hour, 2, 10, QLatin1Char('0')).arg(minute, 2, 10, QLatin1Char('0')));
        } else {
            const int h12 = (hour % 12 == 0) ? 12 : (hour % 12);
            map.insert(QStringLiteral("timeText"),
                       QStringLiteral("%1:%2 %3")
                           .arg(h12)
                           .arg(minute, 2, 10, QLatin1Char('0'))
                           .arg(hour >= 12 ? QStringLiteral("PM") : QStringLiteral("AM")));
        }
        formatted.append(map);
    }
    return formatted;
}

QString ClockEngine::timerDisplay() const
{
    const int secs = static_cast<int>((m_timerRemainingMs + 999) / 1000);
    return formatCountdownSeconds(secs);
}

double ClockEngine::timerProgress() const
{
    if (m_timerTotalMs <= 0) return 0.0;
    return qBound(0.0, static_cast<double>(m_timerRemainingMs) / static_cast<double>(m_timerTotalMs), 1.0);
}

bool ClockEngine::timerRunning() const { return m_timerRunning; }
bool ClockEngine::timerFinished() const { return m_timerFinished; }
QString ClockEngine::timerLabel() const { return m_timerLabel; }

QString ClockEngine::stopwatchDisplay() const
{
    qint64 total = m_stopwatchAccumulatedMs;
    if (m_stopwatchRunning) {
        total += m_stopwatchClock.elapsed();
    }
    return formatStopwatchMs(total);
}

bool ClockEngine::stopwatchRunning() const { return m_stopwatchRunning; }
QVariantList ClockEngine::stopwatchLaps() const { return m_stopwatchLaps; }

bool ClockEngine::followSystemTheme() const { return m_followSystemTheme; }
void ClockEngine::setFollowSystemTheme(bool enabled)
{
    if (m_followSystemTheme == enabled) return;
    m_followSystemTheme = enabled;
    persistState();
    emit settingsChanged();
}

QString ClockEngine::colorSeed() const { return m_colorSeed; }
void ClockEngine::setColorSeed(const QString &seed)
{
    if (m_colorSeed == seed) return;
    m_colorSeed = seed;
    persistState();
    emit settingsChanged();
}

bool ClockEngine::darkTheme() const { return m_darkTheme; }
void ClockEngine::setDarkTheme(bool enabled)
{
    if (m_darkTheme == enabled && !m_followSystemTheme) return;
    m_followSystemTheme = false;
    m_darkTheme = enabled;
    persistState();
    emit settingsChanged();
}

bool ClockEngine::use24Hour() const { return m_use24Hour; }
void ClockEngine::setUse24Hour(bool enabled)
{
    if (m_use24Hour == enabled) return;
    m_use24Hour = enabled;
    persistState();
    emit settingsChanged();
    emit timeUpdated();
    emit worldClocksChanged();
    emit alarmsChanged();
}

bool ClockEngine::showSeconds() const { return m_showSeconds; }
void ClockEngine::setShowSeconds(bool enabled)
{
    if (m_showSeconds == enabled) return;
    m_showSeconds = enabled;
    persistState();
    emit settingsChanged();
}

bool ClockEngine::showAnalogDial() const { return m_showAnalogDial; }
void ClockEngine::setShowAnalogDial(bool enabled)
{
    if (m_showAnalogDial == enabled) return;
    m_showAnalogDial = enabled;
    persistState();
    emit settingsChanged();
}

QString ClockEngine::defaultTone() const { return m_defaultTone; }
void ClockEngine::setDefaultTone(const QString &tone)
{
    if (m_defaultTone == tone) return;
    m_defaultTone = tone;
    persistState();
    emit settingsChanged();
}

void ClockEngine::addWorldCity(const QString &city, const QString &country, const QString &ianaId)
{
    m_worldCities.append(QVariantMap{
        {QStringLiteral("city"), city},
        {QStringLiteral("country"), country},
        {QStringLiteral("iana"), ianaId},
    });
    persistState();
    emit worldClocksChanged();
}

void ClockEngine::removeWorldCity(int index)
{
    if (index < 0 || index >= m_worldCities.size()) return;
    m_worldCities.removeAt(index);
    persistState();
    emit worldClocksChanged();
}

void ClockEngine::addAlarm(int hour, int minute, const QString &label, const QString &repeatText)
{
    const int safeH = qBound(0, hour, 23);
    const int safeM = qBound(0, minute, 59);
    m_alarms.append(QVariantMap{
        {QStringLiteral("hour"), safeH},
        {QStringLiteral("minute"), safeM},
        {QStringLiteral("label"), label.trimmed().isEmpty() ? QStringLiteral("Alarm") : label.trimmed()},
        {QStringLiteral("repeat"), repeatText.trimmed().isEmpty() ? QStringLiteral("Once") : repeatText.trimmed()},
        {QStringLiteral("enabled"), true},
    });
    persistState();
    emit alarmsChanged();
}

void ClockEngine::toggleAlarm(int index)
{
    if (index < 0 || index >= m_alarms.size()) return;
    QVariantMap item = m_alarms.at(index).toMap();
    item.insert(QStringLiteral("enabled"), !item.value(QStringLiteral("enabled")).toBool());
    m_alarms.replace(index, item);
    persistState();
    emit alarmsChanged();
}

void ClockEngine::removeAlarm(int index)
{
    if (index < 0 || index >= m_alarms.size()) return;
    m_alarms.removeAt(index);
    persistState();
    emit alarmsChanged();
}

void ClockEngine::previewSound(const QString &tone)
{
    m_audioService.playChimeOnce(tone);
}

void ClockEngine::setTimerDuration(int seconds, const QString &label)
{
    const qint64 ms = qMax<qint64>(1000, static_cast<qint64>(seconds) * 1000);
    m_timerTotalMs = ms;
    m_timerRemainingMs = ms;
    m_timerLabel = label.trimmed().isEmpty() ? QStringLiteral("Timer") : label.trimmed();
    m_timerRunning = true;
    m_timerFinished = false;
    m_timerClock.restart();
    emit timerChanged();
}

void ClockEngine::toggleTimer()
{
    if (m_timerFinished) {
        m_timerRemainingMs = m_timerTotalMs;
        m_timerFinished = false;
        m_timerRunning = true;
        m_timerClock.restart();
    } else if (m_timerRunning) {
        m_timerRemainingMs = qMax<qint64>(0, m_timerRemainingMs - m_timerClock.elapsed());
        m_timerRunning = false;
    } else {
        m_timerRunning = true;
        m_timerClock.restart();
    }
    emit timerChanged();
}

void ClockEngine::resetTimer()
{
    m_timerRunning = false;
    m_timerFinished = false;
    m_timerRemainingMs = m_timerTotalMs;
    emit timerChanged();
}

void ClockEngine::addMinuteToTimer()
{
    m_timerRemainingMs += 60000;
    m_timerTotalMs = qMax(m_timerTotalMs, m_timerRemainingMs);
    m_timerFinished = false;
    emit timerChanged();
}

void ClockEngine::toggleStopwatch()
{
    if (m_stopwatchRunning) {
        m_stopwatchAccumulatedMs += m_stopwatchClock.elapsed();
        m_stopwatchRunning = false;
    } else {
        m_stopwatchClock.restart();
        m_stopwatchRunning = true;
    }
    emit stopwatchChanged();
}

void ClockEngine::recordLap()
{
    const qint64 total = m_stopwatchAccumulatedMs + (m_stopwatchRunning ? m_stopwatchClock.elapsed() : 0);
    if (total <= 0) return;

    const qint64 prevTotal = m_stopwatchLaps.isEmpty()
        ? 0
        : m_stopwatchLaps.first().toMap().value(QStringLiteral("totalMs")).toLongLong();
    const qint64 split = qMax<qint64>(0, total - prevTotal);

    m_stopwatchLaps.prepend(QVariantMap{
        {QStringLiteral("lapNumber"), m_stopwatchLaps.size() + 1},
        {QStringLiteral("splitText"), formatStopwatchMs(split)},
        {QStringLiteral("totalText"), formatStopwatchMs(total)},
        {QStringLiteral("totalMs"), total},
    });
    emit stopwatchChanged();
}

void ClockEngine::resetStopwatch()
{
    m_stopwatchRunning = false;
    m_stopwatchAccumulatedMs = 0;
    m_stopwatchLaps.clear();
    emit stopwatchChanged();
}

QString ClockEngine::formatStopwatchMs(qint64 ms)
{
    const qint64 safe = qMax<qint64>(0, ms);
    const qint64 hours = safe / 3600000;
    const qint64 minutes = (safe % 3600000) / 60000;
    const qint64 seconds = (safe % 60000) / 1000;
    const qint64 centis = (safe % 1000) / 10;

    if (hours > 0) {
        return QStringLiteral("%1:%2:%3.%4")
            .arg(hours, 2, 10, QLatin1Char('0'))
            .arg(minutes, 2, 10, QLatin1Char('0'))
            .arg(seconds, 2, 10, QLatin1Char('0'))
            .arg(centis, 2, 10, QLatin1Char('0'));
    }
    return QStringLiteral("%1:%2.%3")
        .arg(minutes, 2, 10, QLatin1Char('0'))
        .arg(seconds, 2, 10, QLatin1Char('0'))
        .arg(centis, 2, 10, QLatin1Char('0'));
}

QString ClockEngine::formatCountdownSeconds(int totalSeconds)
{
    const int safe = qMax(0, totalSeconds);
    const int hours = safe / 3600;
    const int minutes = (safe % 3600) / 60;
    const int seconds = safe % 60;

    if (hours > 0) {
        return QStringLiteral("%1:%2:%3")
            .arg(hours, 2, 10, QLatin1Char('0'))
            .arg(minutes, 2, 10, QLatin1Char('0'))
            .arg(seconds, 2, 10, QLatin1Char('0'));
    }
    return QStringLiteral("%1:%2")
        .arg(minutes, 2, 10, QLatin1Char('0'))
        .arg(seconds, 2, 10, QLatin1Char('0'));
}

void ClockEngine::onTick()
{
    refreshClockSnapshot();

    if (m_timerRunning) {
        const qint64 elapsed = m_timerClock.restart();
        m_timerRemainingMs = qMax<qint64>(0, m_timerRemainingMs - elapsed);
        if (m_timerRemainingMs == 0) {
            m_timerRunning = false;
            m_timerFinished = true;
            m_audioService.playChimeOnce(m_defaultTone);
        }
        emit timerChanged();
    }

    if (m_stopwatchRunning) {
        emit stopwatchChanged();
    }
}

void ClockEngine::refreshClockSnapshot()
{
    const QDateTime nextNow = QDateTime::currentDateTime();
    const bool minuteChanged = nextNow.time().minute() != m_now.time().minute();
    m_now = nextNow;
    emit timeUpdated();
    if (minuteChanged) {
        emit worldClocksChanged();
    }
}

void ClockEngine::persistState()
{
    QJsonObject state;
    state.insert(QStringLiteral("followSystemTheme"), m_followSystemTheme);
    state.insert(QStringLiteral("colorSeed"), m_colorSeed);
    state.insert(QStringLiteral("darkTheme"), m_darkTheme);
    state.insert(QStringLiteral("use24Hour"), m_use24Hour);
    state.insert(QStringLiteral("showSeconds"), m_showSeconds);
    state.insert(QStringLiteral("showAnalogDial"), m_showAnalogDial);
    state.insert(QStringLiteral("defaultTone"), m_defaultTone);
    m_storageService.saveState(state);
}

void ClockEngine::restoreState()
{
    const QJsonObject state = m_storageService.loadState();
    if (state.isEmpty()) return;
    m_followSystemTheme = state.value(QStringLiteral("followSystemTheme")).toBool(m_followSystemTheme);
    m_colorSeed = state.value(QStringLiteral("colorSeed")).toString(m_colorSeed);
    m_darkTheme = state.value(QStringLiteral("darkTheme")).toBool(m_darkTheme);
    m_use24Hour = state.value(QStringLiteral("use24Hour")).toBool(m_use24Hour);
    m_showSeconds = state.value(QStringLiteral("showSeconds")).toBool(m_showSeconds);
    m_showAnalogDial = state.value(QStringLiteral("showAnalogDial")).toBool(m_showAnalogDial);
    m_defaultTone = state.value(QStringLiteral("defaultTone")).toString(m_defaultTone);
}
