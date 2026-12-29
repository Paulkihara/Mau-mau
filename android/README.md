# Kenyan Mau Mau — Native Android (Kotlin + Jetpack Compose)

This `/android` directory is a standalone Android Studio project for **Kenyan Mau Mau**.

## Building an Installable APK on GitHub
Every push to `main` or `master` (or manual run via **Actions → Build Android APK → Run workflow**) executes `.github/workflows/build-apk.yml`, which:
1. Runs `gradle testDebugUnitTest`
2. Builds `app-debug.apk` (installable directly on Android devices) and `app-release-unsigned.apk`
3. Uploads both APKs as downloadable workflow artifacts (`KenyanMauMau-debug-apk` and `KenyanMauMau-release-unsigned-apk`).

## Opening Locally in Android Studio
1. Open the `/android` folder in Android Studio (Koala / Ladybug or newer).
2. Let Gradle sync with JDK 17 and Android SDK 35.
3. Run the `app` configuration on an emulator or physical Android phone, or choose **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
