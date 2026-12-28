import React, { useState } from 'react';
import { FileHeart, Loader2, Printer, Copy, Check, AlertTriangle, Clock, Trash2 } from 'lucide-react';
import type { HealthReport } from '../types';

interface ReportViewProps {
  currentReport: HealthReport | null;
  reportHistory: HealthReport[];
  isAnalyzing: boolean;
  analyzeError: string | null;
  readingsCount: number;
  selectedSymptomsCount: number;
  hrrSummary: {
    beforeBpm: number | null;
    afterBpm: number | null;
    recoveryBpm: number | null;
    hrrDrop: number | null;
  };
  onAnalyze: () => void;
  onSelectHistory: (report: HealthReport) => void;
  onDeleteHistory: (generatedAt: string) => void;
}

function riskColorClass(level: HealthReport['riskLevel']): string {
  switch (level) {
    case 'Acil Dikkat':
      return 'text-red-700';
    case 'Yüksek':
      return 'text-red-600';
    case 'Orta':
      return 'text-amber-700';
    default:
      return 'text-emerald-700';
  }
}

export const ReportView: React.FC<ReportViewProps> = ({
  currentReport,
  reportHistory,
  isAnalyzing,
  analyzeError,
  readingsCount,
  selectedSymptomsCount,
  hrrSummary,
  onAnalyze,
  onSelectHistory,
  onDeleteHistory,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!currentReport) return;
    const text = [
      `Diji Nabız Sağlık Raporu — ${new Date(currentReport.generatedAt).toLocaleString('tr-TR')}`,
      currentReport.title,
      `Risk Düzeyi: ${currentReport.riskLevel} (Skor: ${currentReport.riskScore}/100)`,
      '',
      currentReport.summary,
      '',
      currentReport.urgentWarning ? `ACİL UYARI: ${currentReport.urgentWarning}` : '',
      `Öncesi: ${currentReport.phaseAnalysis.beforeComment}`,
      `Sonrası: ${currentReport.phaseAnalysis.afterComment}`,
      `Toparlanma: ${currentReport.phaseAnalysis.recoveryComment}`,
      `HRR: ${currentReport.phaseAnalysis.hrrEvaluation}`,
      '',
      `Belirti Değerlendirmesi: ${currentReport.symptomEvaluation}`,
      '',
      'Diyet ve Yaşam Önerileri:',
      ...currentReport.dietAndLifestylePlan.map(
        (item) => `- ${item.category}: ${item.action} (${item.reason})`
      ),
      '',
      currentReport.disclaimer,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const scoreCircumference = 2 * Math.PI * 44;
  const scoreOffset = currentReport
    ? scoreCircumference * (1 - Math.max(0, Math.min(100, currentReport.riskScore)) / 100)
    : scoreCircumference;

  return (
    <div className="space-y-6">
      {/* Trigger header */}
      <section className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Kişisel Sağlık Raporu</h2>
          <p className="text-sm text-slate-500 mt-1">
            {readingsCount} nabız ölçümü · {selectedSymptomsCount} seçili belirti
            {hrrSummary.hrrDrop !== null ? ` · HRR düşüşü ${hrrSummary.hrrDrop} atım` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {currentReport && (
            <>
              <button
                type="button"
                onClick={handleCopy}
                className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Kopyalandı' : 'Kopyala'}</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
              >
                <Printer className="w-4 h-4" />
                <span>Yazdır / PDF</span>
              </button>
            </>
          )}
          <button
            type="button"
            disabled={isAnalyzing}
            onClick={onAnalyze}
            className="min-h-[48px] px-6 py-3 rounded-xl bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Analiz Ediliyor...</span>
              </>
            ) : (
              <>
                <FileHeart className="w-4 h-4" />
                <span>Analiz Yap</span>
              </>
            )}
          </button>
        </div>
      </section>

      {analyzeError && (
        <div
          role="alert"
          className="rounded-2xl bg-red-50 border border-red-200 p-4 text-sm text-red-800 flex items-start gap-2.5"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{analyzeError}</span>
        </div>
      )}

      {/* Report content */}
      {!currentReport && !isAnalyzing ? (
        <section className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-10 text-center">
          <FileHeart className="w-10 h-10 text-slate-300 mx-auto" strokeWidth={1.5} />
          <h3 className="text-base font-semibold text-slate-900 mt-4">
            Henüz sağlık raporu oluşturulmadı
          </h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto mt-1.5 leading-relaxed">
            Nabız ölçümlerinizi, belirtilerinizi ve yaşam/diyet bilgilerinizi girdikten sonra &quot;Analiz Yap&quot; butonuna basarak size özel Türkçe sağlık raporunuzu alabilirsiniz.
          </p>
        </section>
      ) : currentReport ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <article className="lg:col-span-8 bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8 space-y-6">
            {currentReport.urgentWarning && (
              <div className="rounded-2xl bg-red-50 border border-red-200 p-4 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
                <p className="text-sm font-medium text-red-900 leading-relaxed">
                  {currentReport.urgentWarning}
                </p>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-6 border-b border-slate-100">
              <div className="space-y-2">
                <p className="text-xs text-slate-500 tabular-nums">
                  {new Date(currentReport.generatedAt).toLocaleString('tr-TR')}
                  <span className="mx-2">·</span>
                  <span className={`font-semibold ${riskColorClass(currentReport.riskLevel)}`}>
                    Dikkat Seviyesi: {currentReport.riskLevel}
                  </span>
                </p>
                <h3 className="text-2xl font-bold text-slate-900 tracking-tight text-balance">
                  {currentReport.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
                  {currentReport.summary}
                </p>
              </div>

              {/* Clean Score Ring */}
              <div className="shrink-0 relative w-28 h-28 flex items-center justify-center">
                <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                  <circle cx="50" cy="50" r="44" fill="none" stroke="#e2e8f0" strokeWidth="7" />
                  <circle
                    cx="50"
                    cy="50"
                    r="44"
                    fill="none"
                    stroke={
                      currentReport.riskScore >= 75
                        ? '#059669'
                        : currentReport.riskScore >= 50
                        ? '#d97706'
                        : '#dc2626'
                    }
                    strokeWidth="7"
                    strokeLinecap="round"
                    strokeDasharray={scoreCircumference}
                    strokeDashoffset={scoreOffset}
                  />
                </svg>
                <div className="absolute text-center">
                  <div className="font-mono tabular-nums text-2xl font-bold text-slate-900 leading-none">
                    {currentReport.riskScore}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">/ 100</div>
                </div>
              </div>
            </div>

            {/* Phase Analysis */}
            <div>
              <h4 className="text-sm font-semibold text-slate-900 mb-3">
                Öncesi · Sonrası · Toparlanma Analizi
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-slate-50">
                  <div className="text-xs font-medium text-slate-500">Öncesi (İstirahat)</div>
                  <p className="text-sm text-slate-800 mt-1.5 leading-relaxed">
                    {currentReport.phaseAnalysis.beforeComment}
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50">
                  <div className="text-xs font-medium text-slate-500">Sonrası (Efor)</div>
                  <p className="text-sm text-slate-800 mt-1.5 leading-relaxed">
                    {currentReport.phaseAnalysis.afterComment}
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50">
                  <div className="text-xs font-medium text-slate-500">Toparlanma</div>
                  <p className="text-sm text-slate-800 mt-1.5 leading-relaxed">
                    {currentReport.phaseAnalysis.recoveryComment}
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50">
                  <div className="text-xs font-medium text-slate-500">HRR Değerlendirmesi</div>
                  <p className="text-sm text-slate-800 mt-1.5 leading-relaxed">
                    {currentReport.phaseAnalysis.hrrEvaluation}
                  </p>
                </div>
              </div>
            </div>

            {/* Symptom evaluation */}
            <div className="pt-4 border-t border-slate-100">
              <h4 className="text-sm font-semibold text-slate-900 mb-2">Belirti Değerlendirmesi</h4>
              <p className="text-sm text-slate-700 leading-relaxed">
                {currentReport.symptomEvaluation}
              </p>
            </div>

            {/* Diet and lifestyle plan */}
            <div className="pt-4 border-t border-slate-100">
              <h4 className="text-sm font-semibold text-slate-900 mb-3">
                Diyet ve Yaşam Tarzı Eylem Planı
              </h4>
              <div className="divide-y divide-slate-100">
                {currentReport.dietAndLifestylePlan.map((item, idx) => (
                  <div key={`${item.category}-${idx}`} className="py-3.5 first:pt-0 last:pb-0">
                    <div className="text-xs font-semibold text-red-700">{item.category}</div>
                    <div className="text-sm font-medium text-slate-900 mt-0.5">{item.action}</div>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">{item.reason}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Hourly tips */}
            <div className="pt-4 border-t border-slate-100">
              <h4 className="text-sm font-semibold text-slate-900 mb-2">
                Saatlik Kalp Krizi Önleme Önerileri
              </h4>
              <ul className="space-y-2 text-sm text-slate-700 list-disc pl-5">
                {currentReport.hourlyTips.map((tip, i) => (
                  <li key={i} className="leading-relaxed">
                    {tip}
                  </li>
                ))}
              </ul>
            </div>

            <p className="pt-4 border-t border-slate-100 text-xs text-slate-500 leading-relaxed">
              {currentReport.disclaimer}
            </p>
          </article>

          {/* Past Reports Sidebar */}
          <aside className="lg:col-span-4 bg-white rounded-3xl border border-slate-200/80 shadow-sm p-5 sm:p-6 no-print">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <Clock className="w-4 h-4 text-slate-500" />
              <h3 className="text-sm font-semibold text-slate-900">Geçmiş Raporlar</h3>
            </div>
            {reportHistory.length === 0 ? (
              <p className="text-xs text-slate-500 mt-4">Kayıtlı geçmiş rapor bulunmuyor.</p>
            ) : (
              <div className="divide-y divide-slate-100 mt-2">
                {reportHistory.map((rep) => {
                  const active = rep.generatedAt === currentReport.generatedAt;
                  return (
                    <div
                      key={rep.generatedAt}
                      className={`py-3 flex items-start justify-between gap-2 ${
                        active ? 'opacity-100' : 'opacity-80 hover:opacity-100'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectHistory(rep)}
                        className="text-left min-w-0 flex-1"
                      >
                        <div className="text-sm font-medium text-slate-900 truncate">
                          {rep.title}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                          {new Date(rep.generatedAt).toLocaleDateString('tr-TR')}
                          <span className="mx-1.5">·</span>
                          <span className={riskColorClass(rep.riskLevel)}>{rep.riskLevel}</span>
                          <span className="mx-1.5">·</span>
                          {rep.riskScore}/100
                        </div>
                      </button>
                      <button
                        type="button"
                        aria-label="Raporu sil"
                        onClick={() => onDeleteHistory(rep.generatedAt)}
                        className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </aside>
        </div>
      ) : null}
    </div>
  );
};
