#pragma once

#include <QJsonArray>
#include <QJsonObject>
#include <QObject>
#include <QString>

class StorageService : public QObject
{
    Q_OBJECT

public:
    explicit StorageService(QObject *parent = nullptr);

    QJsonObject loadState() const;
    void saveState(const QJsonObject &state) const;

private:
    QString stateFilePath() const;
};
