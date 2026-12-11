#include "AudioService.h"

#include <QGuiApplication>

AudioService::AudioService(QObject *parent)
    : QObject(parent)
{
}

void AudioService::playChimeOnce(const QString &tone)
{
    Q_UNUSED(tone);
    QGuiApplication::beep();
}

void AudioService::stopChime()
{
}
