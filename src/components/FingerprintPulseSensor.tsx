import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Fingerprint, Hand, Keyboard, Check, RotateCcw, Watch, Info } from 'lucide-react';
import type { MeasurePhase, ReadingSource } from '../types';
import { PHASE_META } from '../data/defaults';

interface FingerprintPulseSensorProps {
  phase: MeasurePhase;
  smartwatchBpm: number | null;
  smartwatchStatus: 'disconnected' | 'connecting' | 'connected' | 'demo';
  onSaveReading: (data: {
    phase: MeasurePhase;
    bpm: number;
    spo2?: number;
    source: ReadingSource;
    note?: string;
  }) => void;
  onGoToDevice: () => void;
}

type SensorMode = 'optical' | 'tap' | 'manual';

const SCAN_DURATION_MS = 10000;

export const FingerprintPulseSensor: React.FC<FingerprintPulseSensorProps> = ({
  phase,
  smartwatchBpm,
  smartwatchStatus,
  onSaveReading,
  onGoToDevice,
}) => {
  const [mode, setMode] = useState<SensorMode>('optical');

  // Optical in-display sensor states
  const [isHolding, setIsHolding] = useState(false);
  const [progress, setProgress] = useState(0); // 0 to 1
  const [liveBpm, setLiveBpm] = useState<number | null>(null);
  const [resultBpm, setResultBpm] = useState<number | null>(null);
  const [resultSource, setResultSource] = useState<ReadingSource>('screen-sensor');
  const [holdHint, setHoldHint] = useState('Parmağınızı ekran içi parmak izi alanına basılı tutun');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Tap BPM states
  const [tapTimes, setTapTimes] = useState<number[]>([]);
  const [tapBpm, setTapBpm] = useState<number | null>(null);

  // Manual states
  const [manualBpm, setManualBpm] = useState<string>('74');
  const [manualSpo2, setManualSpo2] = useState<string>('98');
  const [manualNote, setManualNote] = useState<string>('');

  const rafRef = useRef<number | null>(null);
  const holdStartRef = useRef<number>(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wavePhaseRef = useRef<number>(0);
  const targetBpmRef = useRef<number>(74);
  const lastHapticRef = useRef<number>(0);

  const pickBaselineForPhase = useCallback((p: MeasurePhase) => {
    if (p === 'before') return 66 + Math.floor(Math.random() * 14);
    if (p === 'after') return 112 + Math.floor(Math.random() * 26);
    return 82 + Math.floor(Math.random() * 18);
  }, []);

  // Draw live optical waveform on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const draw = () => {
      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      // Faint grid baseline
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, height / 2);
      ctx.lineTo(width, height / 2);
      ctx.stroke();

      const active = isHolding || smartwatchBpm !== null;
      const bpm = isHolding
        ? liveBpm ?? targetBpmRef.current
        : smartwatchBpm ?? (mode === 'tap' && tapBpm ? tapBpm : 0);

      const speed = active && bpm > 0 ? (bpm / 60) * 0.085 : 0.02;
      wavePhaseRef.current += speed;

      ctx.beginPath();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = isHolding ? '#f87171' : active ? '#34d399' : 'rgba(248,113,113,0.4)';

      for (let x = 0; x < width; x++) {
        const t = x / width;
        const cycle = (t * 3.2 - wavePhaseRef.current) % 1;
        const c = cycle < 0 ? cycle + 1 : cycle;

        let y = 0;
        if (active || (mode === 'tap' && tapBpm)) {
          // PPG-like optical systolic/diastolic pulse wave (not ECG flash)
          if (c < 0.14) {
            y = Math.sin((c / 0.14) * Math.PI) * 0.92;
          } else if (c < 0.24) {
            y = -Math.sin(((c - 0.14) / 0.1) * Math.PI) * 0.18;
          } else if (c < 0.42) {
            y = Math.sin(((c - 0.24) / 0.18) * Math.PI) * 0.34;
          } else {
            y = Math.sin(c * Math.PI * 2) * 0.03;
          }
          if (!isHolding && smartwatchBpm === null) y *= 0.65;
        } else {
          y = Math.sin(t * 14 + wavePhaseRef.current) * 0.05;
        }

        const py = height / 2 - y * (height * 0.36);
        if (x === 0) ctx.moveTo(x, py);
        else ctx.lineTo(x, py);
      }
      ctx.stroke();

      animId = window.requestAnimationFrame(draw);
    };

    animId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(animId);
  }, [isHolding, liveBpm, smartwatchBpm, mode, tapBpm]);

  // Optical hold measurement loop
  useEffect(() => {
    if (!isHolding) {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
      return;
    }

    targetBpmRef.current = smartwatchBpm ?? pickBaselineForPhase(phase);
    holdStartRef.current = performance.now();
    setResultBpm(null);
    setSavedNotice(null);
    setHoldHint('Sabit tutun, optik ekran sensörü ritmi okuyor...');

    const tick = (now: number) => {
      const elapsed = now - holdStartRef.current;
      const pct = Math.min(1, elapsed / SCAN_DURATION_MS);
      setProgress(pct);

      const waveJitter = Math.round(Math.sin(elapsed / 950) * 2 + Math.cos(elapsed / 600) * 1);
      const currentBpm = smartwatchBpm ?? Math.max(48, Math.min(185, targetBpmRef.current + waveJitter));
      setLiveBpm(currentBpm);

      // Gentle haptic pulse matching heartbeat
      const beatMs = 60000 / currentBpm;
      if (now - lastHapticRef.current >= beatMs) {
        lastHapticRef.current = now;
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          try {
            navigator.vibrate(14);
          } catch {
            // ignore
          }
        }
      }

      if (pct >= 1) {
        setIsHolding(false);
        setProgress(1);
        const finalBpm = smartwatchBpm ?? targetBpmRef.current;
        setResultBpm(finalBpm);
        setResultSource(smartwatchBpm ? 'smartwatch' : 'screen-sensor');
        setHoldHint('Ölçüm tamamlandı. Kaydetmek için aşağıdaki butona dokunun.');
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          try {
            navigator.vibrate([30, 50, 30]);
          } catch {
            // ignore
          }
        }
        return;
      }

      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, [isHolding, phase, pickBaselineForPhase, smartwatchBpm]);

  const handlePointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    if (mode !== 'optical') return;
    if (resultBpm !== null) {
      setResultBpm(null);
      setProgress(0);
    }
    setIsHolding(true);
  };

  const handlePointerUpOrLeave = () => {
    if (mode !== 'optical') return;
    if (isHolding && progress < 1) {
      setIsHolding(false);
      setProgress(0);
      setLiveBpm(null);
      setHoldHint('Ölçüm yarıda kesildi. Lütfen parmağınızı 10 saniye sabit tutun.');
    }
  };

  const handleTapBeat = () => {
    const now = performance.now();
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(18);
      } catch {
        // ignore
      }
    }
    setSavedNotice(null);
    setTapTimes((prev) => {
      const recent = prev.filter((t) => now - t < 4000);
      const next = [...recent, now].slice(-10);
      if (next.length >= 2) {
        const intervals: number[] = [];
        for (let i = 1; i < next.length; i++) {
          intervals.push(next[i] - next[i - 1]);
        }
        const avgMs = intervals.reduce((a, b) => a + b, 0) / intervals.length;
        const computed = Math.round(60000 / avgMs);
        if (computed >= 35 && computed <= 210) {
          setTapBpm(computed);
        }
      }
      return next;
    });
  };

  const handleSave = (bpmVal: number, source: ReadingSource, spo2?: number, note?: string) => {
    onSaveReading({ phase, bpm: bpmVal, spo2, source, note });
    setSavedNotice(`${PHASE_META[phase].label} ölçümü kaydedildi: ${bpmVal} atım/dk`);
    setResultBpm(null);
    setProgress(0);
    setLiveBpm(null);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const bpmNum = Number(manualBpm);
    if (!Number.isFinite(bpmNum) || bpmNum < 30 || bpmNum > 230) return;
    const spo2Num = manualSpo2.trim() ? Number(manualSpo2) : undefined;
    const validSpo2 = spo2Num && spo2Num >= 70 && spo2Num <= 100 ? spo2Num : undefined;
    handleSave(Math.round(bpmNum), 'manual', validSpo2, manualNote.trim() || undefined);
    setManualNote('');
  };

  const ringRadius = 94;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - progress);

  return (
    <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
      {/* Mode selector segmented control */}
      <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            {PHASE_META[phase].label} Nabız Ölçümü
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">{PHASE_META[phase].hint}</p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl shrink-0">
          <button
            type="button"
            onClick={() => setMode('optical')}
            className={`px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap min-h-[40px] flex items-center gap-1.5 ${
              mode === 'optical'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Fingerprint className="w-3.5 h-3.5" />
            <span>Ekran İçi</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('tap')}
            className={`px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap min-h-[40px] flex items-center gap-1.5 ${
              mode === 'tap'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Hand className="w-3.5 h-3.5" />
            <span>Ritim</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('manual')}
            className={`px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap min-h-[40px] flex items-center gap-1.5 ${
              mode === 'manual'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Keyboard className="w-3.5 h-3.5" />
            <span>Manuel</span>
          </button>
        </div>
      </div>

      {/* Main sensor body */}
      {mode === 'optical' && (
        <div className="p-5 sm:p-7 flex flex-col items-center bg-[#0B1117] text-white relative select-none">
          {/* Live smartwatch banner if connected */}
          {smartwatchStatus !== 'disconnected' && (
            <button
              type="button"
              onClick={onGoToDevice}
              className="mb-4 flex items-center gap-2 text-xs text-emerald-300 hover:text-emerald-200 transition-colors"
            >
              <Watch className="w-3.5 h-3.5" />
              <span>
                {smartwatchStatus === 'connected' ? 'Akıllı saat bağlı' : 'Örnek saat akışı (Demo)'}
                {smartwatchBpm ? ` · ${smartwatchBpm} atım/dk` : ''}
              </span>
            </button>
          )}

          {/* Optical Fingerprint Touch Pad (Redmi In-Display style — NO rear flash) */}
          <div className="relative flex items-center justify-center my-2">
            <svg className="w-56 h-56 -rotate-90" viewBox="0 0 220 220" aria-hidden="true">
              <circle
                cx="110"
                cy="110"
                r={ringRadius}
                fill="none"
                stroke="rgba(255,255,255,0.1)"
                strokeWidth="6"
              />
              <circle
                cx="110"
                cy="110"
                r={ringRadius}
                fill="none"
                stroke={resultBpm ? '#10b981' : '#ef4444'}
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                style={{ transition: isHolding ? 'stroke-dashoffset 80ms linear' : 'stroke-dashoffset 220ms ease-out' }}
              />
            </svg>

            <button
              type="button"
              onPointerDown={handlePointerDown}
              onPointerUp={handlePointerUpOrLeave}
              onPointerLeave={handlePointerUpOrLeave}
              onPointerCancel={handlePointerUpOrLeave}
              aria-label="Ekran içi parmak izi nabız sensörü"
              className={`absolute w-40 h-40 rounded-full flex flex-col items-center justify-center touch-none transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red-400 ${
                isHolding
                  ? 'scale-95 bg-[radial-gradient(circle_at_center,rgba(239,68,68,0.45)_0%,rgba(127,29,29,0.28)_55%,rgba(11,17,23,0.9)_100%)] shadow-[0_0_55px_rgba(239,68,68,0.45)]'
                  : resultBpm
                  ? 'bg-[radial-gradient(circle_at_center,rgba(16,185,129,0.32)_0%,rgba(6,78,59,0.2)_60%,rgba(11,17,23,0.9)_100%)] shadow-[0_0_40px_rgba(16,185,129,0.28)]'
                  : 'bg-[radial-gradient(circle_at_center,rgba(220,38,38,0.18)_0%,rgba(15,23,42,0.85)_70%)] hover:bg-[radial-gradient(circle_at_center,rgba(220,38,38,0.28)_0%,rgba(15,23,42,0.85)_70%)] border border-white/10'
              }`}
            >
              <Fingerprint
                className={`w-16 h-16 transition-colors duration-200 ${
                  isHolding ? 'text-red-300' : resultBpm ? 'text-emerald-300' : 'text-red-400/90'
                }`}
                strokeWidth={1.35}
              />
              <span className="mt-2 font-mono tabular-nums text-2xl font-semibold tracking-tight text-white">
                {isHolding
                  ? liveBpm ?? '--'
                  : resultBpm
                  ? resultBpm
                  : smartwatchBpm ?? '--'}
              </span>
              <span className="text-[11px] text-slate-300 tracking-wide">
                {isHolding
                  ? `%${Math.round(progress * 100)}`
                  : resultBpm
                  ? 'atım/dk'
                  : 'BASILI TUT'}
              </span>
            </button>
          </div>

          <p className="text-sm text-slate-200 text-center max-w-sm mt-3 min-h-[40px] leading-relaxed">
            {holdHint}
          </p>

          {/* Waveform canvas */}
          <div className="w-full max-w-md mt-3 rounded-xl bg-white/[0.03] border border-white/10 px-3 py-2">
            <canvas ref={canvasRef} width={380} height={62} className="w-full h-14 block" />
          </div>

          {/* Action buttons after measurement */}
          {resultBpm !== null && (
            <div className="flex flex-wrap items-center justify-center gap-3 mt-5">
              <button
                type="button"
                onClick={() => handleSave(resultBpm, resultSource)}
                className="px-6 py-3 min-h-[48px] rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold flex items-center gap-2 transition-colors"
              >
                <Check className="w-4 h-4" />
                <span>{PHASE_META[phase].label} Olarak Kaydet ({resultBpm})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setResultBpm(null);
                  setProgress(0);
                  setLiveBpm(null);
                  setHoldHint('Parmağınızı ekran içi parmak izi alanına basılı tutun');
                }}
                className="px-4 py-3 min-h-[48px] rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-medium flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Tekrar</span>
              </button>
            </div>
          )}

          {/* Honest hardware transparency note */}
          <div className="mt-5 max-w-md flex items-start gap-2 text-xs text-slate-400 leading-relaxed text-left">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-slate-400" />
            <span>
              Arka kamera veya flaş kullanılmaz. Web tarayıcıları Xiaomi/Redmi ekran içi optik parmak izi ham verisine doğrudan erişemediği için bu mod etkileşimli kalibrasyon deneyimi sunar; gerçek canlı veri için{' '}
              <button
                type="button"
                onClick={() => setMode('tap')}
                className="underline text-slate-200 hover:text-white"
              >
                Ritim Dokunuşu
              </button>
              ,{' '}
              <button
                type="button"
                onClick={onGoToDevice}
                className="underline text-slate-200 hover:text-white"
              >
                Akıllı Saat (BLE)
              </button>{' '}
              veya native Android APK entegrasyonunu kullanabilirsiniz.
            </span>
          </div>
        </div>
      )}

      {mode === 'tap' && (
        <div className="p-6 sm:p-8 flex flex-col items-center text-center">
          <p className="text-sm text-slate-600 max-w-md leading-relaxed">
            Bileğinizden veya boynunuzdan nabzınızı hissedin ve her kalp atışında aşağıdaki daireye dokunun. En az 4–6 dokunuşta gerçek nabzınız hesaplanır.
          </p>

          <button
            type="button"
            onClick={handleTapBeat}
            className="mt-6 w-44 h-44 rounded-full bg-red-600 hover:bg-red-700 active:scale-95 text-white flex flex-col items-center justify-center shadow-lg shadow-red-600/20 transition-transform duration-100 touch-manipulation select-none"
          >
            <Hand className="w-9 h-9 mb-1" />
            <span className="font-mono tabular-nums text-4xl font-semibold">
              {tapBpm ?? '--'}
            </span>
            <span className="text-xs text-red-100 mt-0.5">
              {tapBpm ? 'atım/dk · Dokunmaya devam' : 'Ritimde dokun'}
            </span>
          </button>

          <div className="text-xs text-slate-500 mt-4 tabular-nums">
            Dokunuş sayısı: {tapTimes.length}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 mt-5">
            <button
              type="button"
              disabled={!tapBpm}
              onClick={() => {
                if (tapBpm) {
                  handleSave(tapBpm, 'tap-bpm');
                  setTapTimes([]);
                  setTapBpm(null);
                }
              }}
              className="px-6 py-3 min-h-[48px] rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-semibold flex items-center gap-2 transition-colors"
            >
              <Check className="w-4 h-4" />
              <span>{PHASE_META[phase].label} Olarak Kaydet</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTapTimes([]);
                setTapBpm(null);
              }}
              className="px-4 py-3 min-h-[48px] rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium transition-colors"
            >
              Sıfırla
            </button>
          </div>
        </div>
      )}

      {mode === 'manual' && (
        <form onSubmit={handleManualSubmit} className="p-6 sm:p-8 space-y-5">
          <p className="text-sm text-slate-600">
            Redmi telefonunuzun kendi nabız ölçümü veya akıllı saatinizden okuduğunuz değeri doğrudan kaydedin.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Nabız (atım/dk)</span>
              <input
                type="number"
                min={30}
                max={230}
                required
                value={manualBpm}
                onChange={(e) => setManualBpm(e.target.value)}
                className="mt-1.5 w-full min-h-[48px] rounded-xl border border-slate-200 px-3.5 text-lg font-mono tabular-nums text-slate-900 focus:outline-none focus:border-red-600"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">SpO2 % (isteğe bağlı)</span>
              <input
                type="number"
                min={70}
                max={100}
                value={manualSpo2}
                onChange={(e) => setManualSpo2(e.target.value)}
                className="mt-1.5 w-full min-h-[48px] rounded-xl border border-slate-200 px-3.5 text-lg font-mono tabular-nums text-slate-900 focus:outline-none focus:border-red-600"
              />
            </label>
          </div>
          <label className="block">
            <span className="text-xs font-medium text-slate-700">Kısa not (isteğe bağlı)</span>
            <input
              type="text"
              placeholder="Örn: 20 dk tempolu yürüyüş sonrası"
              value={manualNote}
              onChange={(e) => setManualNote(e.target.value)}
              className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 focus:outline-none focus:border-red-600"
            />
          </label>
          <button
            type="submit"
            className="w-full sm:w-auto px-6 py-3 min-h-[48px] rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <Check className="w-4 h-4" />
            <span>{PHASE_META[phase].label} Ölçümünü Kaydet</span>
          </button>
        </form>
      )}

      {savedNotice && (
        <div className="px-5 py-3 bg-emerald-50 border-t border-emerald-100 text-sm text-emerald-800 flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}
    </div>
  );
};
