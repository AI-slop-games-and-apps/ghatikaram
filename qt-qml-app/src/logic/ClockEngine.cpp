#include "ClockEngine.h"

#include <QJsonArray>
#include <QJsonObject>
#include <QSet>
#include <QStringList>
#include <QTimeZone>
#include <QUuid>
#include <QVariantMap>
#include <algorithm>

namespace {
int toJsDayOfWeek(const QDate &date)
{
    // QDate::dayOfWeek(): 1=Mon..7=Sun -> normalize to 0=Sun..6=Sat matching Web
    return date.dayOfWeek() % 7;
}
}

ClockEngine::ClockEngine(QObject *parent)
    : QObject(parent)
    , m_audioService(this)
    , m_storageService(this)
    , m_systemdAlarmService(this)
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
            {QStringLiteral("id"), QStringLiteral("alarm-morning")},
            {QStringLiteral("hour"), 7},
            {QStringLiteral("minute"), 0},
            {QStringLiteral("label"), QStringLiteral("Morning routine")},
            {QStringLiteral("repeatDays"), QVariantList{1, 2, 3, 4, 5}},
            {QStringLiteral("tone"), QStringLiteral("dawn")},
            {QStringLiteral("enabled"), true},
            {QStringLiteral("snoozedUntilMs"), qint64(0)},
        },
        QVariantMap{
            {QStringLiteral("id"), QStringLiteral("alarm-winddown")},
            {QStringLiteral("hour"), 22},
            {QStringLiteral("minute"), 30},
            {QStringLiteral("label"), QStringLiteral("Wind down")},
            {QStringLiteral("repeatDays"), QVariantList{0, 1, 2, 3, 4, 5, 6}},
            {QStringLiteral("tone"), QStringLiteral("chime")},
            {QStringLiteral("enabled"), false},
            {QStringLiteral("snoozedUntilMs"), qint64(0)},
        },
    };

    restoreState();
    syncSystemdNextAlarm();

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
        map.insert(QStringLiteral("repeat"), formatRepeatDays(map.value(QStringLiteral("repeatDays")).toList()));
        formatted.append(map);
    }
    return formatted;
}

QString ClockEngine::nextAlarmSummary() const
{
    QDateTime soonest;
    QString label;
    for (const QVariant &entry : m_alarms) {
        const QVariantMap map = entry.toMap();
        const QDateTime occ = computeNextOccurrence(map, m_now);
        if (!occ.isValid()) continue;
        if (!soonest.isValid() || occ < soonest) {
            soonest = occ;
            label = map.value(QStringLiteral("label")).toString();
        }
    }
    if (!soonest.isValid()) {
        return QStringLiteral("All alarms are currently off");
    }

    const qint64 totalMinutes = qMax<qint64>(1, (m_now.secsTo(soonest) + 59) / 60);
    const qint64 days = totalMinutes / 1440;
    const qint64 hours = (totalMinutes % 1440) / 60;
    const qint64 mins = totalMinutes % 60;

    QStringList parts;
    if (days > 0) parts << QStringLiteral("%1 d").arg(days);
    if (hours > 0) parts << QStringLiteral("%1 hr").arg(hours);
    if (mins > 0 || parts.isEmpty()) parts << QStringLiteral("%1 min").arg(mins);

    return QStringLiteral("Next alarm (%1) in %2").arg(label, parts.join(QLatin1Char(' ')));
}

QString ClockEngine::systemdAlarmStatus() const
{
    return m_systemdAlarmService.statusText();
}

bool ClockEngine::ringing() const { return m_ringing; }
QString ClockEngine::ringingKind() const { return m_ringingKind; }
QString ClockEngine::ringingTitle() const { return m_ringingTitle; }
QString ClockEngine::ringingSubtitle() const { return m_ringingSubtitle; }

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

void ClockEngine::setSystemdSyncEnabled(bool enabled)
{
    m_systemdAlarmService.setEnabled(enabled);
}

void ClockEngine::handleAlarmWakeLaunch(const QString &alarmId)
{
    emit alarmWakeRequested();
    const QDateTime now = QDateTime::currentDateTime();

    // If systemd woke the app slightly past the target second (e.g. up to 90s late after resume),
    // trigger the matching enabled alarm immediately rather than waiting until tomorrow.
    for (int i = 0; i < m_alarms.size(); ++i) {
        QVariantMap alarm = m_alarms.at(i).toMap();
        if (!alarm.value(QStringLiteral("enabled")).toBool()) continue;
        const QString id = alarm.value(QStringLiteral("id")).toString();
        if (!alarmId.isEmpty() && id != alarmId) continue;

        const QDateTime scheduledToday(
            now.date(),
            QTime(alarm.value(QStringLiteral("hour")).toInt(), alarm.value(QStringLiteral("minute")).toInt(), 0));
        const qint64 secsPast = scheduledToday.secsTo(now);
        const qint64 snoozedUntil = alarm.value(QStringLiteral("snoozedUntilMs")).toLongLong();
        const bool snoozeDue = snoozedUntil > 0 && now.toMSecsSinceEpoch() >= snoozedUntil;

        if (snoozeDue || (secsPast >= 0 && secsPast <= 90)) {
            const QString key = QStringLiteral("%1:%2").arg(id, scheduledToday.toString(Qt::ISODate));
            if (m_lastTriggeredKeys.value(id) == key) {
                continue;
            }
            m_lastTriggeredKeys.insert(id, key);
            if (alarm.value(QStringLiteral("repeatDays")).toList().isEmpty()) {
                alarm.insert(QStringLiteral("enabled"), false);
            }
            alarm.insert(QStringLiteral("snoozedUntilMs"), qint64(0));
            m_alarms.replace(i, alarm);
            persistState();
            syncSystemdNextAlarm();
            emit alarmsChanged();
            triggerRing(
                QStringLiteral("alarm"),
                id,
                alarm.value(QStringLiteral("label")).toString(),
                QStringLiteral("%1:%2")
                    .arg(alarm.value(QStringLiteral("hour")).toInt(), 2, 10, QLatin1Char('0'))
                    .arg(alarm.value(QStringLiteral("minute")).toInt(), 2, 10, QLatin1Char('0')),
                alarm.value(QStringLiteral("tone")).toString());
            return;
        }
    }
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

void ClockEngine::addAlarm(
    int hour,
    int minute,
    const QString &label,
    const QVariantList &repeatDays,
    const QString &tone)
{
    const int safeH = qBound(0, hour, 23);
    const int safeM = qBound(0, minute, 59);
    const QString id = QStringLiteral("alarm-%1").arg(QUuid::createUuid().toString(QUuid::Id128).left(8));
    m_alarms.append(QVariantMap{
        {QStringLiteral("id"), id},
        {QStringLiteral("hour"), safeH},
        {QStringLiteral("minute"), safeM},
        {QStringLiteral("label"), label.trimmed().isEmpty() ? QStringLiteral("Alarm") : label.trimmed()},
        {QStringLiteral("repeatDays"), repeatDays},
        {QStringLiteral("tone"), tone.trimmed().isEmpty() ? m_defaultTone : tone.trimmed()},
        {QStringLiteral("enabled"), true},
        {QStringLiteral("snoozedUntilMs"), qint64(0)},
    });
    persistState();
    syncSystemdNextAlarm();
    emit alarmsChanged();
}

void ClockEngine::toggleAlarm(int index)
{
    if (index < 0 || index >= m_alarms.size()) return;
    QVariantMap item = m_alarms.at(index).toMap();
    item.insert(QStringLiteral("enabled"), !item.value(QStringLiteral("enabled")).toBool());
    item.insert(QStringLiteral("snoozedUntilMs"), qint64(0));
    m_alarms.replace(index, item);
    persistState();
    syncSystemdNextAlarm();
    emit alarmsChanged();
}

void ClockEngine::removeAlarm(int index)
{
    if (index < 0 || index >= m_alarms.size()) return;
    m_alarms.removeAt(index);
    persistState();
    syncSystemdNextAlarm();
    emit alarmsChanged();
}

void ClockEngine::testAlarm(int index)
{
    if (index < 0 || index >= m_alarms.size()) return;
    const QVariantMap alarm = m_alarms.at(index).toMap();
    triggerRing(
        QStringLiteral("alarm"),
        alarm.value(QStringLiteral("id")).toString(),
        alarm.value(QStringLiteral("label")).toString(),
        QStringLiteral("Alarm preview"),
        alarm.value(QStringLiteral("tone")).toString());
}

void ClockEngine::dismissRing()
{
    m_audioService.stopChime();
    if (!m_ringing) return;
    m_ringing = false;
    m_ringingKind.clear();
    m_ringingSourceId.clear();
    m_ringingTitle.clear();
    m_ringingSubtitle.clear();
    emit ringingChanged();
}

void ClockEngine::snoozeRing(int snoozeMinutes)
{
    const int safeMins = qMax(1, snoozeMinutes);
    if (m_ringingKind == QStringLiteral("alarm") && !m_ringingSourceId.isEmpty()) {
        const qint64 snoozeUntil = QDateTime::currentDateTime().addSecs(safeMins * 60).toMSecsSinceEpoch();
        for (int i = 0; i < m_alarms.size(); ++i) {
            QVariantMap alarm = m_alarms.at(i).toMap();
            if (alarm.value(QStringLiteral("id")).toString() == m_ringingSourceId) {
                alarm.insert(QStringLiteral("enabled"), true);
                alarm.insert(QStringLiteral("snoozedUntilMs"), snoozeUntil);
                m_alarms.replace(i, alarm);
                break;
            }
        }
        persistState();
        syncSystemdNextAlarm();
        emit alarmsChanged();
    }
    dismissRing();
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

QString ClockEngine::formatRepeatDays(const QVariantList &repeatDays)
{
    static const QStringList kNames = {
        QStringLiteral("Sun"), QStringLiteral("Mon"), QStringLiteral("Tue"),
        QStringLiteral("Wed"), QStringLiteral("Thu"), QStringLiteral("Fri"),
        QStringLiteral("Sat"),
    };

    QList<int> days;
    QSet<int> seen;
    for (const QVariant &v : repeatDays) {
        const int d = v.toInt();
        if (d >= 0 && d <= 6 && !seen.contains(d)) {
            seen.insert(d);
            days.append(d);
        }
    }
    std::sort(days.begin(), days.end());

    if (days.isEmpty()) return QStringLiteral("Once");
    if (days.size() == 7) return QStringLiteral("Every day");
    if (days == QList<int>{1, 2, 3, 4, 5}) return QStringLiteral("Weekdays");
    if (days == QList<int>{0, 6}) return QStringLiteral("Weekends");

    QStringList labels;
    for (int d : days) labels << kNames.at(d);
    return labels.join(QStringLiteral(" · "));
}

QDateTime ClockEngine::computeNextOccurrence(const QVariantMap &alarm, const QDateTime &now)
{
    if (!alarm.value(QStringLiteral("enabled")).toBool()) {
        return {};
    }

    const qint64 snoozedUntil = alarm.value(QStringLiteral("snoozedUntilMs")).toLongLong();
    if (snoozedUntil > now.toMSecsSinceEpoch()) {
        return QDateTime::fromMSecsSinceEpoch(snoozedUntil);
    }

    const int hour = alarm.value(QStringLiteral("hour")).toInt();
    const int minute = alarm.value(QStringLiteral("minute")).toInt();
    const QVariantList repeatDays = alarm.value(QStringLiteral("repeatDays")).toList();

    for (int dayOffset = 0; dayOffset <= 7; ++dayOffset) {
        const QDate candidateDate = now.date().addDays(dayOffset);
        const QDateTime candidate(candidateDate, QTime(hour, minute, 0));
        if (candidate <= now) {
            continue;
        }
        if (repeatDays.isEmpty() || repeatDays.contains(toJsDayOfWeek(candidateDate))) {
            return candidate;
        }
    }

    return {};
}

void ClockEngine::onTick()
{
    refreshClockSnapshot();
    evaluateAlarms(m_now);

    if (m_timerRunning) {
        const qint64 elapsed = m_timerClock.restart();
        m_timerRemainingMs = qMax<qint64>(0, m_timerRemainingMs - elapsed);
        if (m_timerRemainingMs == 0) {
            m_timerRunning = false;
            m_timerFinished = true;
            triggerRing(
                QStringLiteral("timer"),
                QStringLiteral("timer-active"),
                m_timerLabel,
                QStringLiteral("Timer complete"),
                m_defaultTone);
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
        emit alarmsChanged();
    }
}

void ClockEngine::evaluateAlarms(const QDateTime &now)
{
    const qint64 nowMs = now.toMSecsSinceEpoch();
    const int todayDow = toJsDayOfWeek(now.date());

    for (int i = 0; i < m_alarms.size(); ++i) {
        QVariantMap alarm = m_alarms.at(i).toMap();
        if (!alarm.value(QStringLiteral("enabled")).toBool()) continue;

        const QString id = alarm.value(QStringLiteral("id")).toString();
        const qint64 snoozedUntil = alarm.value(QStringLiteral("snoozedUntilMs")).toLongLong();
        const QVariantList repeatDays = alarm.value(QStringLiteral("repeatDays")).toList();
        const int hour = alarm.value(QStringLiteral("hour")).toInt();
        const int minute = alarm.value(QStringLiteral("minute")).toInt();

        QString triggerKey;
        if (snoozedUntil > 0 && nowMs >= snoozedUntil) {
            triggerKey = QStringLiteral("%1:snooze:%2").arg(id).arg(snoozedUntil);
        } else if ((repeatDays.isEmpty() || repeatDays.contains(todayDow)) &&
                   now.time().hour() == hour &&
                   now.time().minute() == minute &&
                   now.time().second() == 0) {
            triggerKey = QStringLiteral("%1:%2-%3:%4")
                             .arg(id, now.date().toString(Qt::ISODate))
                             .arg(hour)
                             .arg(minute);
        }

        if (!triggerKey.isEmpty() && m_lastTriggeredKeys.value(id) != triggerKey) {
            m_lastTriggeredKeys.insert(id, triggerKey);
            if (repeatDays.isEmpty()) {
                alarm.insert(QStringLiteral("enabled"), false);
            }
            alarm.insert(QStringLiteral("snoozedUntilMs"), qint64(0));
            m_alarms.replace(i, alarm);
            persistState();
            syncSystemdNextAlarm();
            emit alarmsChanged();

            triggerRing(
                QStringLiteral("alarm"),
                id,
                alarm.value(QStringLiteral("label")).toString(),
                QStringLiteral("%1:%2").arg(hour, 2, 10, QLatin1Char('0')).arg(minute, 2, 10, QLatin1Char('0')),
                alarm.value(QStringLiteral("tone")).toString());
            break;
        }
    }
}

void ClockEngine::syncSystemdNextAlarm()
{
    QDateTime soonest;
    QString soonestId;
    QString soonestLabel;
    const QDateTime now = QDateTime::currentDateTime();

    for (const QVariant &entry : m_alarms) {
        const QVariantMap map = entry.toMap();
        const QDateTime occ = computeNextOccurrence(map, now);
        if (!occ.isValid()) continue;
        if (!soonest.isValid() || occ < soonest) {
            soonest = occ;
            soonestId = map.value(QStringLiteral("id")).toString();
            soonestLabel = map.value(QStringLiteral("label")).toString();
        }
    }

    if (soonest.isValid()) {
        m_systemdAlarmService.syncNextAlarm(soonest, soonestId, soonestLabel);
    } else {
        m_systemdAlarmService.clearScheduledAlarm();
    }
}

void ClockEngine::triggerRing(
    const QString &kind,
    const QString &sourceId,
    const QString &title,
    const QString &subtitle,
    const QString &tone)
{
    m_ringing = true;
    m_ringingKind = kind;
    m_ringingSourceId = sourceId;
    m_ringingTitle = title.isEmpty() ? QStringLiteral("Alarm") : title;
    m_ringingSubtitle = subtitle;
    m_audioService.startRingLoop(tone.isEmpty() ? m_defaultTone : tone);
    emit ringingChanged();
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
    state.insert(QStringLiteral("worldCities"), QJsonArray::fromVariantList(m_worldCities));
    state.insert(QStringLiteral("alarms"), QJsonArray::fromVariantList(m_alarms));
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

    if (state.contains(QStringLiteral("worldCities")) && state.value(QStringLiteral("worldCities")).isArray()) {
        m_worldCities = state.value(QStringLiteral("worldCities")).toArray().toVariantList();
    }
    if (state.contains(QStringLiteral("alarms")) && state.value(QStringLiteral("alarms")).isArray()) {
        m_alarms = state.value(QStringLiteral("alarms")).toArray().toVariantList();
    }
}
