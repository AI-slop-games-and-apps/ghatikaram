#include "StorageService.h"

#include <QDir>
#include <QFile>
#include <QJsonDocument>
#include <QStandardPaths>

StorageService::StorageService(QObject *parent)
    : QObject(parent)
{
}

QString StorageService::stateFilePath() const
{
    const QString dirPath = QStandardPaths::writableLocation(QStandardPaths::AppDataLocation);
    QDir().mkpath(dirPath);
    return dirPath + QStringLiteral("/meridian-state.json");
}

QJsonObject StorageService::loadState() const
{
    QFile file(stateFilePath());
    if (!file.open(QIODevice::ReadOnly)) {
        return {};
    }
    const QJsonDocument doc = QJsonDocument::fromJson(file.readAll());
    return doc.isObject() ? doc.object() : QJsonObject{};
}

void StorageService::saveState(const QJsonObject &state) const
{
    QFile file(stateFilePath());
    if (!file.open(QIODevice::WriteOnly | QIODevice::Truncate)) {
        return;
    }
    file.write(QJsonDocument(state).toJson(QJsonDocument::Compact));
}
