/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Bell,
  FileHeart,
  HeartPulse,
  Trash2,
  Watch,
  X,
  WifiOff,
  Download,
} from 'lucide-react';
import type {
  AppTab,
  HealthReport,
  HeartRateReading,
  HourlyAlertRule,
  LifestyleLog,
  MeasurePhase,
  ReadingSource,
  ScreenTimeSettings,
  UserProfile,
} from './types';
import {
  DEFAULT_HOURLY_ALERTS,
  DEFAULT_LIFESTYLE,
  DEFAULT_PROFILE,
  DEFAULT_SCREEN_TIME,
  PHASE_META,
  SOURCE_LABELS,
  SYMPTOM_CATALOG,
} from './data/defaults';
import { useLocalStorage } from './hooks/useLocalStorage';
import { useSmartwatchBLE } from './hooks/useSmartwatchBLE';
import { usePWAInstall } from './hooks/usePWAInstall';
import { FingerprintPulseSensor } from './components/FingerprintPulseSensor';
import { PhaseChart } from './components/PhaseChart';
import { HealthLifestyleView } from './components/HealthLifestyleView';
import { ReportView } from './components/ReportView';
import { AlertsView } from './components/AlertsView';
import { WatchAndApkView } from './components/WatchAndApkView';

const NAV_ITEMS: Array<{ id: AppTab; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'measure', label: 'Ölçüm', shortLabel: 'Ölçüm', icon: HeartPulse },
  { id: 'health', label: 'Sağlık', shortLabel: 'Sağlık', icon: Activity },
  { id: 'report', label: 'Rapor', shortLabel: 'Rapor', icon: FileHeart },
  { id: 'alerts', label: 'Uyarılar', shortLabel: 'Uyarılar', icon: Bell },
  { id: 'device', label: 'Saat & APK', shortLabel: 'Saat/APK', icon: Watch },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('measure');
  const [phase, setPhase] = useState<MeasurePhase>('before');

  // Persisted offline-first state
  const [readings, setReadings] = useLocalStorage<HeartRateReading[]>('dijinabiz_readings_v1', []);
  const [selectedSymptoms, setSelectedSymptoms] = useLocalStorage<string[]>('dijinabiz_symptoms_v1', []);
  const [lifestyle, setLifestyle] = useLocalStorage<LifestyleLog>('dijinabiz_lifestyle_v1', DEFAULT_LIFESTYLE);
  const [profile, setProfile] = useLocalStorage<UserProfile>('dijinabiz_profile_v1', DEFAULT_PROFILE);
  const [hourlyAlerts, setHourlyAlerts] = useLocalStorage<HourlyAlertRule[]>('dijinabiz_hourly_alerts_v1', DEFAULT_HOURLY_ALERTS);
  const [screenTime, setScreenTime] = useLocalStorage<ScreenTimeSettings>('dijinabiz_screen_time_v1', DEFAULT_SCREEN_TIME);
  const [reportHistory, setReportHistory] = useLocalStorage<HealthReport[]>('dijinabiz_reports_v1', []);
  const [currentReport, setCurrentReport] = useState<HealthReport | null>(() => reportHistory[0] ?? null);

  // Analysis state
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);

  // Live smartwatch BLE
  const ble = useSmartwatchBLE();

  // PWA install prompt
  const pwa = usePWAInstall();

  // Online status
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  // Notifications & Screen time session counter
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });
  const [toast, setToast] = useState<{ title: string; message: string } | null>(null);
  const firedHoursRef = useRef<Set<string>>(new Set());
  const lastBreakAlertMinuteRef = useRef<number>(0);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const triggerAlert = useCallback(
    (title: string, message: string) => {
      setToast({ title, message });
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate([40, 60, 40]);
        } catch {
          // ignore
        }
      }
      if (
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        try {
          new Notification(`Diji Nabız — ${title}`, {
            body: message,
            icon: '/pwa-192x192.png',
          });
        } catch {
          // ignore
        }
      }
    },
    []
  );

  // Session screen time ticker & hourly heart alert scheduler
  useEffect(() => {
    const timer = window.setInterval(() => {
      setSessionSeconds((prev) => {
        const next = prev + 1;
        if (screenTime.alertsEnabled && screenTime.breakIntervalMinutes > 0) {
          const mins = Math.floor(next / 60);
          if (
            mins > 0 &&
            mins % screenTime.breakIntervalMinutes === 0 &&
            mins !== lastBreakAlertMinuteRef.current
          ) {
            lastBreakAlertMinuteRef.current = mins;
            triggerAlert(
              'Ekran Süresi Molası',
              `${mins} dakikadır ekrandasınız. 20 saniye uzağa bakın, omuzlarınızı gevşetin ve birkaç adım atın.`
            );
          }
        }
        return next;
      });
    }, 1000);

    const hourlyChecker = window.setInterval(() => {
      const now = new Date();
      const hour = now.getHours();
      const minute = now.getMinutes();
      const key = `${now.toDateString()}-${hour}`;
      if (minute <= 2 && !firedHoursRef.current.has(key)) {
        const rule = hourlyAlerts.find((r) => r.hour === hour && r.enabled);
        if (rule) {
          firedHoursRef.current.add(key);
          triggerAlert(`${String(hour).padStart(2, '0')}:00 · ${rule.title}`, rule.message);
        }
      }
    }, 30000);

    return () => {
      window.clearInterval(timer);
      window.clearInterval(hourlyChecker);
    };
  }, [hourlyAlerts, screenTime.alertsEnabled, screenTime.breakIntervalMinutes, triggerAlert]);

  const handleRequestNotificationPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotificationPermission('unsupported');
      return;
    }
    try {
      const res = await Notification.requestPermission();
      setNotificationPermission(res);
      if (res === 'granted') {
        triggerAlert('Bildirimler Etkin', 'Saatlik kalp sağlığı ve ekran süresi uyarıları açık.');
      }
    } catch {
      // ignore
    }
  };

  const handleSendTestNotification = () => {
    const nowHour = new Date().getHours();
    const matched = hourlyAlerts.find((a) => a.hour === nowHour) ?? hourlyAlerts[0];
    triggerAlert(
      matched ? `${matched.focus} Hatırlatması` : 'Saatlik Kalp Uyarısı',
      matched
        ? matched.message
        : 'Kısa bir mola verin, bir bardak su için ve 3 derin nefes alın.'
    );
  };

  const handleSaveReading = useCallback(
    (data: {
      phase: MeasurePhase;
      bpm: number;
      spo2?: number;
      source: ReadingSource;
      note?: string;
    }) => {
      const item: HeartRateReading = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        phase: data.phase,
        bpm: data.bpm,
        spo2: data.spo2,
        source: data.source,
        note: data.note,
        timestamp: new Date().toISOString(),
      };
      setReadings((prev) => [item, ...prev].slice(0, 120));
    },
    [setReadings]
  );

  const handleDeleteReading = (id: string) => {
    setReadings((prev) => prev.filter((r) => r.id !== id));
  };

  const handleToggleSymptom = (id: string) => {
    setSelectedSymptoms((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  const handleUpdateAlert = (hour: number, patch: Partial<HourlyAlertRule>) => {
    setHourlyAlerts((prev) =>
      prev.map((rule) => (rule.hour === hour ? { ...rule, ...patch } : rule))
    );
  };

  const handleToggleAllAlerts = (enabled: boolean) => {
    setHourlyAlerts((prev) => prev.map((rule) => ({ ...rule, enabled })));
  };

  // Phase summaries & HRR
  const hrrSummary = useMemo(() => {
    const latestBefore = readings.find((r) => r.phase === 'before') ?? null;
    const latestAfter = readings.find((r) => r.phase === 'after') ?? null;
    const latestRecovery = readings.find((r) => r.phase === 'recovery') ?? null;
    const hrrDrop =
      latestAfter && latestRecovery ? latestAfter.bpm - latestRecovery.bpm : null;
    return {
      beforeBpm: latestBefore?.bpm ?? null,
      afterBpm: latestAfter?.bpm ?? null,
      recoveryBpm: latestRecovery?.bpm ?? null,
      hrrDrop,
    };
  }, [readings]);

  const handleAnalyze = async () => {
    setActiveTab('report');
    setAnalyzeError(null);
    setIsAnalyzing(true);
    try {
      const symptomsLabels = selectedSymptoms
        .map((id) => SYMPTOM_CATALOG.find((s) => s.id === id)?.label)
        .filter((v): v is string => Boolean(v));

      const criticalLabels = selectedSymptoms
        .map((id) => SYMPTOM_CATALOG.find((s) => s.id === id && s.severity === 'critical')?.label)
        .filter((v): v is string => Boolean(v));

      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile,
          readings: readings.slice(0, 25),
          hrrSummary,
          symptoms: symptomsLabels,
          criticalSymptoms: criticalLabels,
          lifestyle,
          screenTimeMinutes: screenTime.dailyMinutesManual,
          screenTimeGoalMinutes: screenTime.goalMinutes,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Sağlık raporu alınamadı.');
      }
      if (!data?.report) {
        throw new Error('Geçersiz rapor yanıtı alındı.');
      }

      const newReport = data.report as HealthReport;
      setCurrentReport(newReport);
      setReportHistory((prev) => [newReport, ...prev].slice(0, 15));
    } catch (err: unknown) {
      setAnalyzeError(
        err instanceof Error
          ? err.message
          : 'Bağlantı hatası. Lütfen internet bağlantınızı kontrol edip tekrar deneyin.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleDeleteReport = (generatedAt: string) => {
    setReportHistory((prev) => {
      const next = prev.filter((r) => r.generatedAt !== generatedAt);
      if (currentReport?.generatedAt === generatedAt) {
        setCurrentReport(next[0] ?? null);
      }
      return next;
    });
  };

  const currentHourRule = hourlyAlerts.find((a) => a.hour === new Date().getHours());

  return (
    <div className="min-h-screen bg-[#f6f7f8] text-slate-900 flex flex-col">
      {/* Top navigation bar: strict 3-zone contract on desktop, compact bar on mobile */}
      <header className="sticky top-0 z-30 h-14 md:h-16 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('measure')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-red-600 rounded"
          >
            <img
              src="/icon.svg"
              alt=""
              width={26}
              height={26}
              className="w-[26px] h-[26px] rounded-md shrink-0"
            />
            <span>Diji Nabız</span>
          </button>

          {/* Zone 2: 5 concise single-line nav links (desktop) */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium" aria-label="Ana menü">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors ${
                    active
                      ? 'border-red-600 text-slate-900'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => void handleAnalyze()}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
            >
              Analiz Yap
            </button>
          </div>
        </div>
      </header>

      {/* Main workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-12">
        {activeTab === 'measure' && (
          <div className="space-y-6">
            {/* Phase selector & contextual heading */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
                  Ekran İçi Nabız Ölçümü
                </h1>
                <p className="text-sm text-slate-500 mt-1">
                  Öncesi, sonrası ve toparlanma nabzınızı parmak izi alanından kaydedin
                </p>
              </div>

              <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl shrink-0">
                {(['before', 'after', 'recovery'] as MeasurePhase[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPhase(p)}
                    className={`px-4 py-2 min-h-[42px] rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                      phase === p
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {PHASE_META[p].label}
                  </button>
                ))}
              </div>
            </div>

            {/* Full-width 4-metric summary strip */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
                <div className="text-xs text-slate-500">Öncesi (İstirahat)</div>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-slate-900">
                    {hrrSummary.beforeBpm ?? '--'}
                  </span>
                  <span className="text-xs text-slate-500">atım/dk</span>
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
                <div className="text-xs text-slate-500">Sonrası (Efor)</div>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-red-600">
                    {hrrSummary.afterBpm ?? '--'}
                  </span>
                  <span className="text-xs text-slate-500">atım/dk</span>
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
                <div className="text-xs text-slate-500">Toparlanma</div>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-emerald-700">
                    {hrrSummary.recoveryBpm ?? '--'}
                  </span>
                  <span className="text-xs text-slate-500">atım/dk</span>
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
                <div className="text-xs text-slate-500">HRR Düşüşü</div>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-slate-900">
                    {hrrSummary.hrrDrop !== null ? hrrSummary.hrrDrop : '--'}
                  </span>
                  <span className="text-xs text-slate-500">
                    {hrrSummary.hrrDrop !== null
                      ? hrrSummary.hrrDrop >= 12
                        ? 'atım · iyi'
                        : 'atım'
                      : 'Sonrası − Top.'}
                  </span>
                </div>
              </div>
            </section>

            {/* Primary 2-column balanced workspace */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7">
                <FingerprintPulseSensor
                  phase={phase}
                  smartwatchBpm={ble.liveBpm}
                  smartwatchStatus={ble.status}
                  onSaveReading={handleSaveReading}
                  onGoToDevice={() => setActiveTab('device')}
                />
              </div>

              <div className="lg:col-span-5 space-y-6">
                {/* Chart */}
                <section className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-5 sm:p-6">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-base font-semibold text-slate-900">Nabız Seyri</h2>
                    <span className="text-xs font-mono tabular-nums text-slate-500">
                      {readings.length} kayıt
                    </span>
                  </div>
                  <PhaseChart readings={readings} />
                </section>

                {/* Recent readings */}
                <section className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-5 sm:p-6">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h2 className="text-base font-semibold text-slate-900">Son Ölçümler</h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('health')}
                      className="text-xs font-medium text-red-700 hover:text-red-800"
                    >
                      Belirti ekle
                    </button>
                  </div>
                  {readings.length === 0 ? (
                    <p className="text-sm text-slate-500 py-6 text-center">
                      Henüz kayıtlı ölçüm yok. Yukarıdaki ekran içi parmak izi alanına basılı tutarak ilk ölçümünüzü kaydedin.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto mt-1">
                      {readings.slice(0, 12).map((r) => (
                        <div
                          key={r.id}
                          className="py-3 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-slate-900 flex items-center gap-2">
                              <span className="font-mono tabular-nums font-bold">
                                {r.bpm} atım/dk
                              </span>
                              <span className="text-slate-300" aria-hidden="true">
                                ·
                              </span>
                              <span
                                className={
                                  r.phase === 'after'
                                    ? 'text-red-600'
                                    : r.phase === 'recovery'
                                    ? 'text-emerald-700'
                                    : 'text-slate-700'
                                }
                              >
                                {PHASE_META[r.phase].label}
                              </span>
                            </div>
                            <div className="text-xs text-slate-500 mt-0.5 tabular-nums truncate">
                              {new Date(r.timestamp).toLocaleTimeString('tr-TR', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                              <span className="mx-1.5">·</span>
                              {SOURCE_LABELS[r.source]}
                              {r.spo2 ? ` · SpO2 %${r.spo2}` : ''}
                              {r.note ? ` · ${r.note}` : ''}
                            </div>
                          </div>
                          <button
                            type="button"
                            aria-label="Ölçümü sil"
                            onClick={() => handleDeleteReading(r.id)}
                            className="min-w-[38px] min-h-[38px] rounded-lg flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Quick contextual reminder card */}
                <button
                  type="button"
                  onClick={() => setActiveTab('alerts')}
                  className="w-full text-left bg-white rounded-3xl border border-slate-200/80 shadow-sm p-5 hover:border-slate-300 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-500">
                      Bu saatin kalp sağlığı hatırlatması
                    </span>
                    <span className="text-xs font-mono tabular-nums text-slate-500">
                      {String(new Date().getHours()).padStart(2, '0')}:00
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-slate-900 mt-1.5">
                    {currentHourRule?.title ?? 'Saatlik Kalp Molası'}
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {currentHourRule?.message ?? 'Bir bardak su için ve kısa süre hareket edin.'}
                  </p>
                </button>

                {/* In-app PWA install prompt when available */}
                {pwa.isInstallable && !pwa.isInstalled && (
                  <button
                    type="button"
                    onClick={() => void pwa.install()}
                    className="w-full min-h-[48px] px-5 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>Diji Nabız&apos;ı Telefona Kur</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'health' && (
          <HealthLifestyleView
            selectedSymptoms={selectedSymptoms}
            onToggleSymptom={handleToggleSymptom}
            lifestyle={lifestyle}
            onChangeLifestyle={setLifestyle}
            profile={profile}
            onChangeProfile={setProfile}
            onRequestAnalyze={() => void handleAnalyze()}
          />
        )}

        {activeTab === 'report' && (
          <ReportView
            currentReport={currentReport}
            reportHistory={reportHistory}
            isAnalyzing={isAnalyzing}
            analyzeError={analyzeError}
            readingsCount={readings.length}
            selectedSymptomsCount={selectedSymptoms.length}
            hrrSummary={hrrSummary}
            onAnalyze={() => void handleAnalyze()}
            onSelectHistory={setCurrentReport}
            onDeleteHistory={handleDeleteReport}
          />
        )}

        {activeTab === 'alerts' && (
          <AlertsView
            hourlyAlerts={hourlyAlerts}
            onUpdateAlert={handleUpdateAlert}
            onToggleAllAlerts={handleToggleAllAlerts}
            screenTime={screenTime}
            onChangeScreenTime={setScreenTime}
            sessionSeconds={sessionSeconds}
            notificationPermission={notificationPermission}
            onRequestNotificationPermission={() => void handleRequestNotificationPermission()}
            onSendTestNotification={handleSendTestNotification}
          />
        )}

        {activeTab === 'device' && (
          <WatchAndApkView
            bleSupported={ble.supported}
            bleStatus={ble.status}
            deviceName={ble.deviceName}
            liveBpm={ble.liveBpm}
            lastUpdated={ble.lastUpdated}
            contactDetected={ble.contactDetected}
            rrIntervalMs={ble.rrIntervalMs}
            history={ble.history}
            bleError={ble.error}
            onConnectBLE={() => void ble.connectBLE()}
            onStartDemo={ble.startDemoStream}
            onDisconnect={ble.disconnect}
            onSaveLiveReading={handleSaveReading}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Bar (Thumb-zone navigation) */}
      <nav
        aria-label="Mobil alt menü"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  active ? 'text-red-600' : 'text-slate-500'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium tracking-tight whitespace-nowrap">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* In-app notification toast (hourly heart prevention & screen time alerts) */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 right-4 left-4 sm:left-auto sm:w-96 z-50 rounded-2xl bg-slate-900 text-white shadow-xl p-4 flex items-start gap-3"
        >
          <Bell className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold">{toast.title}</div>
            <p className="text-xs text-slate-300 mt-1 leading-relaxed">{toast.message}</p>
          </div>
          <button
            type="button"
            aria-label="Bildirimi kapat"
            onClick={() => setToast(null)}
            className="text-slate-400 hover:text-white p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Offline indicator */}
      {!isOnline && (
        <div className="fixed bottom-20 md:bottom-6 left-4 z-50 rounded-xl bg-amber-600 text-white px-3.5 py-2 text-xs font-medium shadow-lg flex items-center gap-2">
          <WifiOff className="w-3.5 h-3.5" />
          <span>Çevrimdışı mod — verileriniz cihazda saklanıyor.</span>
        </div>
      )}
    </div>
  );
}
