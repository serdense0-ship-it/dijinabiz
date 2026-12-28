import React, { useState } from 'react';
import { Bluetooth, BluetoothConnected, Download, Smartphone, Watch, Check, AlertCircle, Code2 } from 'lucide-react';
import type { MeasurePhase, ReadingSource } from '../types';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface WatchAndApkViewProps {
  bleSupported: boolean;
  bleStatus: 'disconnected' | 'connecting' | 'connected' | 'demo';
  deviceName: string;
  liveBpm: number | null;
  lastUpdated: string | null;
  contactDetected: boolean | null;
  rrIntervalMs: number | null;
  history: Array<{ time: string; bpm: number }>;
  bleError: string | null;
  onConnectBLE: () => void;
  onStartDemo: () => void;
  onDisconnect: () => void;
  onSaveLiveReading: (data: { phase: MeasurePhase; bpm: number; source: ReadingSource; note?: string }) => void;
}

const CAPACITOR_CONFIG = JSON.stringify(
  {
    appId: 'com.dijinabiz.app',
    appName: 'Diji Nabız',
    webDir: 'dist',
    bundledWebRuntime: false,
    server: {
      androidScheme: 'https',
    },
    plugins: {
      LocalNotifications: {
        smallIcon: 'ic_stat_pulse',
        iconColor: '#B91C1C',
      },
    },
  },
  null,
  2
);

const ANDROID_MANIFEST_SNIPPET = `<!-- Arka kamera veya flaş izni KESİNLİKLE yoktur -->
<uses-permission android:name="android.permission.BLUETOOTH_CONNECT" />
<uses-permission android:name="android.permission.BLUETOOTH_SCAN" />
<uses-permission android:name="android.permission.USE_BIOMETRIC" />
<uses-permission android:name="android.permission.BODY_SENSORS" />
<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
<uses-permission android:name="android.permission.VIBRATE" />`;

const GITHUB_ACTION_YML = `name: Diji Nabız APK Oluştur
on:
  workflow_dispatch:
  push:
    branches: [main, master]
jobs:
  build-apk:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22 }
      - uses: actions/setup-java@v4
        with: { distribution: temurin, java-version: 21 }
      - uses: android-actions/setup-android@v3
      - run: npm install && npm run build
      - run: npm install --no-save @capacitor/core @capacitor/cli @capacitor/android && npx cap add android || true && npx cap sync android
      - working-directory: android
        run: ./gradlew assembleDebug --no-daemon
      - uses: actions/upload-artifact@v4
        with:
          name: DijiNabiz-debug-apk
          path: android/app/build/outputs/apk/debug/app-debug.apk`;

function downloadTextFile(filename: string, content: string, mime = 'application/json') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const WatchAndApkView: React.FC<WatchAndApkViewProps> = ({
  bleSupported,
  bleStatus,
  deviceName,
  liveBpm,
  lastUpdated,
  contactDetected,
  rrIntervalMs,
  history,
  bleError,
  onConnectBLE,
  onStartDemo,
  onDisconnect,
  onSaveLiveReading,
}) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [showCommands, setShowCommands] = useState(false);

  const handleSavePhase = (phase: MeasurePhase) => {
    if (!liveBpm) return;
    onSaveLiveReading({
      phase,
      bpm: liveBpm,
      source: 'smartwatch',
      note: bleStatus === 'demo' ? 'Örnek saat akışı (Demo)' : deviceName || 'Bluetooth Saat',
    });
    const label = phase === 'before' ? 'Öncesi' : phase === 'after' ? 'Sonrası' : 'Toparlanma';
    setSavedMsg(`${label} fazına kaydedildi: ${liveBpm} atım/dk`);
    window.setTimeout(() => setSavedMsg(null), 2600);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Smartwatch BLE integration */}
        <section className="lg:col-span-6 bg-white rounded-3xl border border-slate-200/80 shadow-sm p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Akıllı Saat Entegrasyonu
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Standart Bluetooth Nabız Profili (BLE 0x180D / 0x2A37) ile anlık takip
              </p>
            </div>
            <Watch className="w-5 h-5 text-slate-400 shrink-0" />
          </div>

          <div className="rounded-2xl bg-[#0B1117] text-white p-5 flex items-center justify-between gap-4">
            <div>
              <div className="text-xs text-slate-400">
                {bleStatus === 'connected'
                  ? deviceName
                  : bleStatus === 'demo'
                  ? 'Örnek Saat Akışı (Demo)'
                  : 'Bağlı saat yok'}
              </div>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="font-mono tabular-nums text-4xl font-bold">
                  {liveBpm ?? '--'}
                </span>
                <span className="text-sm text-slate-400">atım/dk</span>
              </div>
              <div className="text-xs text-slate-400 mt-1.5 tabular-nums">
                {lastUpdated ? `Son güncelleme: ${lastUpdated}` : 'Anlık veri bekleniyor'}
                {rrIntervalMs ? ` · RR: ${rrIntervalMs} ms` : ''}
                {contactDetected !== null
                  ? ` · Temas: ${contactDetected ? 'Algılandı' : 'Yok'}`
                  : ''}
              </div>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center shrink-0">
              {bleStatus === 'connected' || bleStatus === 'demo' ? (
                <BluetoothConnected className="w-6 h-6 text-emerald-400" />
              ) : (
                <Bluetooth className="w-6 h-6 text-slate-400" />
              )}
            </div>
          </div>

          {/* Save live smartwatch BPM directly to a phase */}
          {liveBpm !== null && (
            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-600">
                Anlık değeri doğrudan faz olarak kaydet:
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleSavePhase('before')}
                  className="min-h-[42px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
                >
                  Öncesi
                </button>
                <button
                  type="button"
                  onClick={() => handleSavePhase('after')}
                  className="min-h-[42px] rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors"
                >
                  Sonrası
                </button>
                <button
                  type="button"
                  onClick={() => handleSavePhase('recovery')}
                  className="min-h-[42px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition-colors"
                >
                  Toparlanma
                </button>
              </div>
            </div>
          )}

          {savedMsg && (
            <div className="text-xs text-emerald-700 flex items-center gap-1.5">
              <Check className="w-4 h-4" />
              <span>{savedMsg}</span>
            </div>
          )}

          {bleError && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{bleError}</span>
            </div>
          )}

          <div className="flex flex-wrap gap-2.5">
            {bleStatus === 'disconnected' || bleStatus === 'connecting' ? (
              <>
                <button
                  type="button"
                  disabled={bleStatus === 'connecting'}
                  onClick={onConnectBLE}
                  className="min-h-[46px] px-5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
                >
                  <Bluetooth className="w-4 h-4" />
                  <span>
                    {bleStatus === 'connecting' ? 'Aranıyor...' : 'Bluetooth Saat Bağla'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onStartDemo}
                  className="min-h-[46px] px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium transition-colors"
                >
                  Demo Akış Başlat
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onDisconnect}
                className="min-h-[46px] px-5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-800 text-sm font-semibold transition-colors"
              >
                Bağlantıyı Kes
              </button>
            )}
          </div>

          {!bleSupported && (
            <p className="text-xs text-slate-500 leading-relaxed">
              Not: Bu tarayıcı Web Bluetooth desteklemiyor. Gerçek akıllı saat bağlantısı için Android/Redmi&apos;de Google Chrome veya APK paketini kullanabilirsiniz.
            </p>
          )}

          {history.length > 0 && (
            <div className="pt-3 border-t border-slate-100">
              <div className="text-xs font-medium text-slate-600 mb-2">
                Son Anlık Değerler
              </div>
              <div className="flex items-end gap-1 h-14">
                {history.slice(-24).map((pt, idx) => {
                  const pct = Math.max(20, Math.min(100, ((pt.bpm - 45) / 110) * 100));
                  return (
                    <div
                      key={`${pt.time}-${idx}`}
                      title={`${pt.time}: ${pt.bpm} atım/dk`}
                      className="flex-1 bg-red-500/80 rounded-t-sm"
                      style={{ height: `${pct}%` }}
                    />
                  );
                })}
              </div>
            </div>
          )}

          <p className="text-xs text-slate-500 leading-relaxed">
            Uyumlu cihazlar: Standart Bluetooth Nabız Yayını (HR Broadcast) açan Redmi Watch, Xiaomi Smart Band, Amazfit, Garmin, Polar ve göğüs bantları.
          </p>
        </section>

        {/* Redmi PWA & APK Package Center */}
        <section className="lg:col-span-6 bg-white rounded-3xl border border-slate-200/80 shadow-sm p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Redmi Kurulum ve APK Merkezi
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Tam ekran uygulama kurulumu ve Android Studio / Capacitor APK dosyaları
              </p>
            </div>
            <Smartphone className="w-5 h-5 text-slate-400 shrink-0" />
          </div>

          {/* Direct PWA install */}
          <div className="p-4 rounded-2xl bg-slate-50 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">
              1. Hızlı Kurulum (Uygulama Gibi Ana Ekrana Ekle)
            </h3>
            {isInstalled ? (
              <p className="text-xs text-emerald-700 font-medium flex items-center gap-1.5">
                <Check className="w-4 h-4" />
                <span>Diji Nabız şu an bağımsız uygulama olarak kurulu.</span>
              </p>
            ) : isInstallable ? (
              <button
                type="button"
                onClick={() => void install()}
                className="min-h-[46px] px-5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Diji Nabız&apos;ı Telefona Kur</span>
              </button>
            ) : isIOS ? (
              <p className="text-xs text-slate-600 leading-relaxed">
                Safari&apos;de alt çubuktaki <strong>Paylaş</strong> simgesine dokunup <strong>Ana Ekrana Ekle</strong> seçeneğini seçin.
              </p>
            ) : isAndroid ? (
              <p className="text-xs text-slate-600 leading-relaxed">
                Redmi / Android Chrome menüsünden (<strong>⋮</strong>) <strong>Uygulamayı Yükle</strong> veya <strong>Ana Ekrana Ekle</strong> seçeneğini kullanabilirsiniz.
              </p>
            ) : (
              <p className="text-xs text-slate-600 leading-relaxed">
                Adres çubuğundaki <strong>Yükle</strong> simgesinden veya telefondaki Chrome tarayıcısından tam ekran uygulama olarak kurabilirsiniz.
              </p>
            )}
          </div>

          {/* Real Android APK export bundle info */}
          <div className="p-4 rounded-2xl bg-slate-50 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">
              2. Gerçek Android APK Oluşturma (3 Hızlı Yol)
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Bu web ortamında Java/Android SDK bulunmadığından <code className="font-mono">.apk</code> ikili dosyası doğrudan burada derlenmez; ancak projeye tüm Capacitor ve otomatik APK derleme dosyaları (<strong>arka kamera/flaş izni olmadan</strong>) eklendi:
            </p>
            <ol className="text-xs text-slate-700 space-y-1.5 list-decimal pl-4 leading-relaxed">
              <li>
                <strong>GitHub Actions (Önerilen):</strong> Projeyi GitHub&apos;a aktarın; <em>Actions → Diji Nabız APK Oluştur</em> iş akışı otomatik çalışır ve <strong>DijiNabiz-debug-apk</strong> dosyasını indirmenize sunar.
              </li>
              <li>
                <strong>PWABuilder (2 dk):</strong> Uygulamayı yayınlayıp HTTPS adresini <code className="font-mono">pwabuilder.com</code> sitesine girerek Android APK paketinizi indirin.
              </li>
              <li>
                <strong>Android Studio / Yerel:</strong> Aşağıdaki komutlarla <code className="font-mono">app-debug.apk</code> çıktısı alın.
              </li>
            </ol>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => downloadTextFile('build-apk.yml', GITHUB_ACTION_YML, 'text/yaml')}
                className="min-h-[42px] px-4 rounded-xl bg-red-600 hover:bg-red-700 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>build-apk.yml</span>
              </button>
              <button
                type="button"
                onClick={() => downloadTextFile('capacitor.config.json', CAPACITOR_CONFIG)}
                className="min-h-[42px] px-4 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-xs font-medium text-slate-800 inline-flex items-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>capacitor.config.json</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadTextFile('AndroidManifest-permissions.xml', ANDROID_MANIFEST_SNIPPET, 'text/xml')
                }
                className="min-h-[42px] px-4 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-xs font-medium text-slate-800 inline-flex items-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Android İzinleri (XML)</span>
              </button>
              <button
                type="button"
                onClick={() => setShowCommands((v) => !v)}
                className="min-h-[42px] px-4 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-xs font-medium text-slate-800 inline-flex items-center gap-1.5 transition-colors"
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>{showCommands ? 'Komutları Gizle' : 'Yerel Komutlar'}</span>
              </button>
            </div>

            {showCommands && (
              <pre className="p-3.5 rounded-xl bg-[#0B1117] text-slate-100 text-[11px] font-mono overflow-x-auto leading-relaxed">
{`npm install
npm run build
npm install --no-save @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npx cap sync android
cd android && ./gradlew assembleDebug
# Çıktı: android/app/build/outputs/apk/debug/app-debug.apk`}
              </pre>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
