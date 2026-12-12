#include "AudioService.h"

#include <QGuiApplication>
#include <QtMath>
#include <cmath>
#include <vector>

#ifdef MERIDIAN_HAS_MULTIMEDIA
#include <QAudioDevice>
#include <QAudioFormat>
#include <QMediaDevices>
#endif

namespace {
constexpr int kSampleRate = 44100;

struct ToneNote {
    double freqHz;
    double startSec;
    double durationSec;
    bool triangle;
};
}

AudioService::AudioService(QObject *parent)
    : QObject(parent)
{
    m_loopTimer.setInterval(1800);
    connect(&m_loopTimer, &QTimer::timeout, this, [this]() {
        playSynthesizedBuffer(m_activeTone);
    });
}

AudioService::~AudioService()
{
    stopChime();
}

void AudioService::playChimeOnce(const QString &tone)
{
    stopChime();
    playSynthesizedBuffer(tone);
}

void AudioService::startRingLoop(const QString &tone)
{
    stopChime();
    m_activeTone = tone.isEmpty() ? QStringLiteral("dawn") : tone;
    playSynthesizedBuffer(m_activeTone);
    m_loopTimer.start();
}

void AudioService::stopChime()
{
    m_loopTimer.stop();
#ifdef MERIDIAN_HAS_MULTIMEDIA
    if (m_audioSink) {
        m_audioSink->stop();
        m_audioSink.reset();
    }
#endif
    if (m_pcmBuffer.isOpen()) {
        m_pcmBuffer.close();
    }
}

QByteArray AudioService::synthesizeTonePcm(const QString &tone)
{
    std::vector<ToneNote> notes;
    if (tone == QStringLiteral("pulse")) {
        notes = {
            {880.0, 0.00, 0.14, true},
            {880.0, 0.22, 0.14, true},
            {1174.66, 0.44, 0.26, true},
        };
    } else if (tone == QStringLiteral("chime")) {
        notes = {
            {587.33, 0.00, 0.45, false},
            {880.00, 0.30, 0.65, false},
        };
    } else {
        notes = {
            {523.25, 0.00, 0.35, false},
            {659.25, 0.22, 0.38, false},
            {783.99, 0.44, 0.55, true},
        };
    }

    constexpr double totalSec = 1.15;
    const int sampleCount = static_cast<int>(kSampleRate * totalSec);
    std::vector<double> mix(static_cast<size_t>(sampleCount), 0.0);

    for (const ToneNote &n : notes) {
        const int startIdx = static_cast<int>(n.startSec * kSampleRate);
        const int durSamples = static_cast<int>(n.durationSec * kSampleRate);
        const int endIdx = qMin(sampleCount, startIdx + durSamples);
        for (int i = startIdx; i < endIdx; ++i) {
            const double t = static_cast<double>(i - startIdx) / kSampleRate;
            const double phase = t * n.freqHz;
            double sample = 0.0;
            if (n.triangle) {
                const double frac = phase - std::floor(phase);
                sample = 4.0 * std::abs(frac - 0.5) - 1.0;
            } else {
                sample = qSin(2.0 * M_PI * phase);
            }
            const double envAttack = qMin(1.0, t / 0.025);
            const double envDecay = qMax(0.0, 1.0 - (t / n.durationSec));
            mix[static_cast<size_t>(i)] += sample * envAttack * envDecay * 0.28;
        }
    }

    QByteArray pcm;
    pcm.resize(sampleCount * static_cast<int>(sizeof(qint16)));
    auto *out = reinterpret_cast<qint16 *>(pcm.data());
    for (int i = 0; i < sampleCount; ++i) {
        const double clamped = qBound(-0.95, mix[static_cast<size_t>(i)], 0.95);
        out[i] = static_cast<qint16>(clamped * 32767.0);
    }
    return pcm;
}

void AudioService::playSynthesizedBuffer(const QString &tone)
{
#ifdef MERIDIAN_HAS_MULTIMEDIA
    const QAudioDevice device = QMediaDevices::defaultAudioOutput();
    if (!device.isNull()) {
        QAudioFormat format;
        format.setSampleRate(kSampleRate);
        format.setChannelCount(1);
        format.setSampleFormat(QAudioFormat::Int16);

        if (m_audioSink) {
            m_audioSink->stop();
            m_audioSink.reset();
        }
        if (m_pcmBuffer.isOpen()) {
            m_pcmBuffer.close();
        }

        m_pcmData = synthesizeTonePcm(tone);
        m_pcmBuffer.setData(m_pcmData);
        if (m_pcmBuffer.open(QIODevice::ReadOnly)) {
            m_audioSink = std::make_unique<QAudioSink>(device, format);
            m_audioSink->start(&m_pcmBuffer);
            return;
        }
    }
#else
    Q_UNUSED(tone);
#endif
    QGuiApplication::beep();
}
