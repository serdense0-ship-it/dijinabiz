# Diji Nabız — Android APK Derleme Rehberi

Bu proje doğrudan **Android APK** olarak derlenmeye hazır Capacitor yapılandırması ve **kamera/flaş izni olmayan** Kotlin köprüsüyle birlikte gelir.

> Not: AI Studio'nun web çalışma ortamında Java/Android SDK bulunmadığından imzalı `.apk` ikili dosyası doğrudan burada üretilemez. Aşağıdaki 3 yöntemden biriyle APK dosyanızı birkaç dakikada alabilirsiniz.

## Yöntem 1: GitHub Actions ile Ücretsiz Otomatik APK (Önerilen)
Bilgisayarınıza Android Studio kurmanıza gerek yoktur:
1. Projeyi GitHub deponuza aktarın (AI Studio **GitHub** panelinden).
2. GitHub'da **Actions** sekmesini açın.
3. **Diji Nabız APK Oluştur** iş akışını çalıştırın (otomatik de çalışır).
4. İşlem bitince **Artifacts → DijiNabiz-debug-apk** üzerinden `app-debug.apk` dosyasını indirip Redmi telefonunuza kurun.

## Yöntem 2: PWABuilder ile 2 Dakikada APK
1. Uygulamayı **Publish / Yayınla** ile HTTPS adresine yayınlayın.
2. [pwabuilder.com](https://www.pwabuilder.com) adresine yayınlanan URL'yi girin.
3. **Package for stores → Android → Download** seçeneğiyle doğrudan `.apk` / `.aab` paketini indirin.

## Yöntem 3: Yerel Bilgisayarda Android Studio / Gradle
```bash
npm install
npm run build
npm install --no-save @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npx cap sync android
cd android && ./gradlew assembleDebug
```
Çıktı dosyası: `android/app/build/outputs/apk/debug/app-debug.apk`

## İzinler (Arka Kamera / Flaş YOK)
- `BLUETOOTH_CONNECT`, `BLUETOOTH_SCAN` (Akıllı saat nabız bağlantısı)
- `USE_BIOMETRIC`, `BODY_SENSORS` (Parmak izi dokunuşu ve donanım nabız sensörü)
- `POST_NOTIFICATIONS`, `VIBRATE` (Saatlik kalp sağlığı ve ekran süresi uyarıları)
