import React from 'react';
import { Bell, BellOff, Monitor, Send, ShieldCheck } from 'lucide-react';
import type { HourlyAlertRule, ScreenTimeSettings } from '../types';
import { FOCUS_OPTIONS } from '../data/defaults';

interface AlertsViewProps {
  hourlyAlerts: HourlyAlertRule[];
  onUpdateAlert: (hour: number, patch: Partial<HourlyAlertRule>) => void;
  onToggleAllAlerts: (enabled: boolean) => void;
  screenTime: ScreenTimeSettings;
  onChangeScreenTime: (next: ScreenTimeSettings) => void;
  sessionSeconds: number;
  notificationPermission: NotificationPermission | 'unsupported';
  onRequestNotificationPermission: () => void;
  onSendTestNotification: () => void;
}

function formatDuration(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const AlertsView: React.FC<AlertsViewProps> = ({
  hourlyAlerts,
  onUpdateAlert,
  onToggleAllAlerts,
  screenTime,
  onChangeScreenTime,
  sessionSeconds,
  notificationPermission,
  onRequestNotificationPermission,
  onSendTestNotification,
}) => {
  const activeCount = hourlyAlerts.filter((a) => a.enabled).length;
  const screenPct = Math.min(
    100,
    Math.round((screenTime.dailyMinutesManual / Math.max(1, screenTime.goalMinutes)) * 100)
  );
  const hoursUsed = Math.floor(screenTime.dailyMinutesManual / 60);
  const minsUsed = screenTime.dailyMinutesManual % 60;

  return (
    <div className="space-y-6">
      {/* Notification permission + Screen time grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/80 shadow-sm p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Ekran Süresi Bildirimleri</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Uzun ekran süresi stres ve hareketsizliği artırabilir
              </p>
            </div>
            <Monitor className="w-5 h-5 text-slate-400 shrink-0" />
          </div>

          <div className="p-4 rounded-2xl bg-slate-50">
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-slate-500">Bugünkü telefon ekran süresi</span>
              <span className="font-mono tabular-nums text-xs text-slate-500">
                Hedef: {Math.round(screenTime.goalMinutes / 60)} sa
              </span>
            </div>
            <div className="flex items-baseline justify-between mt-1">
              <div className="font-mono tabular-nums text-2xl font-bold text-slate-900">
                {hoursUsed} sa {minsUsed} dk
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-600">
                Oturum: {formatDuration(sessionSeconds)}
              </span>
            </div>
            <div className="mt-3 h-2 w-full rounded-full bg-slate-200 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  screenPct >= 100 ? 'bg-red-600' : screenPct >= 80 ? 'bg-amber-500' : 'bg-slate-900'
                }`}
                style={{ width: `${screenPct}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Bugünkü süre (dk)</span>
              <input
                type="number"
                min={0}
                max={960}
                value={screenTime.dailyMinutesManual}
                onChange={(e) =>
                  onChangeScreenTime({
                    ...screenTime,
                    dailyMinutesManual: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 font-mono tabular-nums text-sm focus:outline-none focus:border-red-600"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Mola uyarısı (dk)</span>
              <select
                value={screenTime.breakIntervalMinutes}
                onChange={(e) =>
                  onChangeScreenTime({
                    ...screenTime,
                    breakIntervalMinutes: Number(e.target.value),
                  })
                }
                className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm bg-white focus:outline-none focus:border-red-600"
              >
                <option value={20}>Her 20 dakika</option>
                <option value={30}>Her 30 dakika</option>
                <option value={45}>Her 45 dakika</option>
                <option value={60}>Her 60 dakika</option>
              </select>
            </label>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-100">
            <span className="text-sm text-slate-700 font-medium">Ekran molası uyarıları</span>
            <button
              type="button"
              onClick={() =>
                onChangeScreenTime({ ...screenTime, alertsEnabled: !screenTime.alertsEnabled })
              }
              className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold transition-colors ${
                screenTime.alertsEnabled
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {screenTime.alertsEnabled ? 'Açık' : 'Kapalı'}
            </button>
          </div>

          {/* Browser Notification permission */}
          <div className="pt-4 border-t border-slate-100 space-y-3">
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <ShieldCheck className="w-4 h-4 text-slate-500 shrink-0" />
              <span>
                Tarayıcı / Telefon Bildirim Durumu:{' '}
                <strong className="text-slate-900">
                  {notificationPermission === 'granted'
                    ? 'İzin verildi'
                    : notificationPermission === 'denied'
                    ? 'Engellendi'
                    : notificationPermission === 'unsupported'
                    ? 'Desteklenmiyor (uygulama içi uyarı aktif)'
                    : 'Henüz istenmedi'}
                </strong>
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {notificationPermission === 'default' && (
                <button
                  type="button"
                  onClick={onRequestNotificationPermission}
                  className="min-h-[44px] px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <Bell className="w-4 h-4" />
                  <span>Bildirimlere İzin Ver</span>
                </button>
              )}
              <button
                type="button"
                onClick={onSendTestNotification}
                className="min-h-[44px] px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Test Uyarısı Gönder</span>
              </button>
            </div>
          </div>
        </section>

        {/* Hourly heart attack prevention schedule */}
        <section className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/80 shadow-sm p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Saatlik Kalp Krizi Önlemi Uyarıları
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {activeCount} / {hourlyAlerts.length} saat etkin · Her saat başı kısa sağlık hatırlatması
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onToggleAllAlerts(true)}
                className="min-h-[38px] px-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-800 transition-colors"
              >
                Tümünü Aç
              </button>
              <button
                type="button"
                onClick={() => onToggleAllAlerts(false)}
                className="min-h-[38px] px-3 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-600 transition-colors"
              >
                Tümünü Kapat
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto pr-1 mt-1">
            {hourlyAlerts.map((rule) => (
              <div
                key={rule.hour}
                className={`py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-opacity ${
                  rule.enabled ? 'opacity-100' : 'opacity-55'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="font-mono tabular-nums text-sm font-semibold text-slate-900 w-14 shrink-0 pt-0.5">
                    {String(rule.hour).padStart(2, '0')}:00
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900">{rule.title}</div>
                    <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{rule.message}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 pl-14 sm:pl-0">
                  <select
                    aria-label={`${rule.hour}:00 uyarı odağı`}
                    value={rule.focus}
                    onChange={(e) =>
                      onUpdateAlert(rule.hour, {
                        focus: e.target.value as HourlyAlertRule['focus'],
                      })
                    }
                    className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700 focus:outline-none focus:border-red-600"
                  >
                    {FOCUS_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    aria-label={`${rule.hour}:00 uyarısını ${rule.enabled ? 'kapat' : 'aç'}`}
                    onClick={() => onUpdateAlert(rule.hour, { enabled: !rule.enabled })}
                    className={`min-h-[38px] min-w-[44px] px-2.5 rounded-lg inline-flex items-center justify-center transition-colors ${
                      rule.enabled
                        ? 'bg-red-600 text-white hover:bg-red-700'
                        : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                    }`}
                  >
                    {rule.enabled ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
