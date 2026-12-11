#pragma once

#include <QObject>
#include <QString>

class AudioService : public QObject
{
    Q_OBJECT

public:
    explicit AudioService(QObject *parent = nullptr);

    void playChimeOnce(const QString &tone);
    void stopChime();
};
