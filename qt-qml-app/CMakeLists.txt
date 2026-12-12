cmake_minimum_required(VERSION 3.21)
project(meridian-clock VERSION 1.0.0 LANGUAGES C CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_AUTOMOC ON)
set(CMAKE_POSITION_INDEPENDENT_CODE ON)

find_package(Qt6 6.5 REQUIRED COMPONENTS
    Core
    Gui
    Quick
    QuickControls2
    Network
)

find_package(Qt6 QUIET COMPONENTS Multimedia)

qt_standard_project_setup(REQUIRES 6.5)

qt_add_executable(meridian-clock
    src/main.cpp
    src/logic/ClockEngine.h
    src/logic/ClockEngine.cpp
    src/services/AudioService.h
    src/services/AudioService.cpp
    src/services/StorageService.h
    src/services/StorageService.cpp
    src/services/SystemdAlarmService.h
    src/services/SystemdAlarmService.cpp
)

target_include_directories(meridian-clock PRIVATE
    src/logic
    src/services
)

set_source_files_properties(qml/MaterialTheme.qml PROPERTIES
    QT_QML_SINGLETON_TYPE TRUE
)

qt_add_qml_module(meridian-clock
    URI MeridianClock
    VERSION 1.0
    QML_FILES
        qml/Main.qml
        qml/MaterialTheme.qml
        qml/VectorIcon.qml
        qml/AnalogClockFace.qml
        qml/WorldClockPage.qml
        qml/AlarmPage.qml
        qml/TimerPage.qml
        qml/StopwatchPage.qml
        qml/SettingsPage.qml
    RESOURCES
        qtquickcontrols2.conf
)

target_link_libraries(meridian-clock PRIVATE
    Qt6::Core
    Qt6::Gui
    Qt6::Quick
    Qt6::QuickControls2
    Qt6::Network
)

if(Qt6Multimedia_FOUND)
    target_compile_definitions(meridian-clock PRIVATE MERIDIAN_HAS_MULTIMEDIA)
    target_link_libraries(meridian-clock PRIVATE Qt6::Multimedia)
endif()

if(ANDROID)
    set_target_properties(meridian-clock PROPERTIES
        QT_ANDROID_PACKAGE_SOURCE_DIR "${CMAKE_CURRENT_SOURCE_DIR}/android"
        QT_ANDROID_PACKAGE_NAME "org.example.meridianclock"
        QT_ANDROID_VERSION_NAME "${PROJECT_VERSION}"
        QT_ANDROID_VERSION_CODE 1
        QT_ANDROID_MIN_SDK_VERSION 26
        QT_ANDROID_TARGET_SDK_VERSION 35
    )
elseif(UNIX AND NOT APPLE)
    include(GNUInstallDirs)
    install(TARGETS meridian-clock
        RUNTIME DESTINATION ${CMAKE_INSTALL_BINDIR}
    )
    install(FILES packaging/org.example.meridianclock.desktop
        DESTINATION ${CMAKE_INSTALL_DATADIR}/applications
    )
    install(FILES packaging/meridian-clock.svg
        DESTINATION ${CMAKE_INSTALL_DATADIR}/icons/hicolor/scalable/apps
    )
endif()

if(NOT ANDROID)
    find_package(Qt6 REQUIRED COMPONENTS Test)
    enable_testing()
    qt_add_executable(tst_clockengine
        tests/tst_clockengine.cpp
        src/logic/ClockEngine.h
        src/logic/ClockEngine.cpp
        src/services/AudioService.h
        src/services/AudioService.cpp
        src/services/StorageService.h
        src/services/StorageService.cpp
        src/services/SystemdAlarmService.h
        src/services/SystemdAlarmService.cpp
    )
    target_include_directories(tst_clockengine PRIVATE src/logic src/services)
    target_link_libraries(tst_clockengine PRIVATE Qt6::Core Qt6::Gui Qt6::Test)
    if(Qt6Multimedia_FOUND)
        target_compile_definitions(tst_clockengine PRIVATE MERIDIAN_HAS_MULTIMEDIA)
        target_link_libraries(tst_clockengine PRIVATE Qt6::Multimedia)
    endif()
    add_test(NAME tst_clockengine COMMAND tst_clockengine)
endif()
