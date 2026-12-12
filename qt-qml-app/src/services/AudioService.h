#pragma once

#include <QBuffer>
#include <QByteArray>
#include <QObject>
#include <QString>
#include <QTimer>

#ifdef MERIDIAN_HAS_MULTIMEDIA
#include <QAudioSink>
#include <memory>
#endif

class AudioService : public QObject
{
    Q_OBJECT

public:
    explicit AudioService(QObject *parent = nullptr);
    ~AudioService() override;

    void playChimeOnce(const QString &tone);
    void startRingLoop(const QString &tone);
    void stopChime();

private:
    static QByteArray synthesizeTonePcm(const QString &tone);
    void playSynthesizedBuffer(const QString &tone);

    QTimer m_loopTimer;
    QString m_activeTone{QStringLiteral("dawn")};
    QByteArray m_pcmData;
    QBuffer m_pcmBuffer;

#ifdef MERIDIAN_HAS_MULTIMEDIA
    std::unique_ptr<QAudioSink> m_audioSink;
#endif
};
