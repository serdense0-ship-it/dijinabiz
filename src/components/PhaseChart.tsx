import React from 'react';
import type { HeartRateReading } from '../types';
import { PHASE_META } from '../data/defaults';

interface PhaseChartProps {
  readings: HeartRateReading[];
}

export const PhaseChart: React.FC<PhaseChartProps> = ({ readings }) => {
  const ordered = [...readings].slice(0, 18).reverse();

  if (ordered.length < 2) {
    return (
      <div className="h-44 flex items-center justify-center text-sm text-slate-500 text-center px-4">
        Grafiğin oluşması için en az 2 nabız ölçümü (Öncesi, Sonrası veya Toparlanma) kaydedin.
      </div>
    );
  }

  const width = 560;
  const height = 190;
  const padL = 38;
  const padR = 16;
  const padT = 18;
  const padB = 34;

  const bpms = ordered.map((r) => r.bpm);
  const minVal = Math.max(40, Math.min(...bpms) - 10);
  const maxVal = Math.min(200, Math.max(...bpms) + 10);
  const span = Math.max(20, maxVal - minVal);

  const xOf = (i: number) =>
    padL + (i / Math.max(1, ordered.length - 1)) * (width - padL - padR);
  const yOf = (v: number) =>
    padT + (1 - (v - minVal) / span) * (height - padT - padB);

  const pathD = ordered
    .map((r, i) => `${i === 0 ? 'M' : 'L'} ${xOf(i).toFixed(1)} ${yOf(r.bpm).toFixed(1)}`)
    .join(' ');

  const phaseColor = (p: HeartRateReading['phase']) =>
    p === 'before' ? '#0f172a' : p === 'after' ? '#dc2626' : '#059669';

  const yTicks = [minVal, Math.round((minVal + maxVal) / 2), maxVal];

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto min-w-[300px]"
        role="img"
        aria-label="Nabız ölçüm grafiği"
      >
        {yTicks.map((t) => (
          <g key={t}>
            <line
              x1={padL}
              x2={width - padR}
              y1={yOf(t)}
              y2={yOf(t)}
              stroke="#e2e8f0"
              strokeDasharray="3 4"
            />
            <text
              x={padL - 8}
              y={yOf(t) + 4}
              textAnchor="end"
              className="fill-slate-400 text-[10px]"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {t}
            </text>
          </g>
        ))}

        <path
          d={pathD}
          fill="none"
          stroke="#cbd5e1"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {ordered.map((r, i) => {
          const cx = xOf(i);
          const cy = yOf(r.bpm);
          const color = phaseColor(r.phase);
          return (
            <g key={r.id}>
              {r.phase === 'before' && (
                <circle cx={cx} cy={cy} r={5.5} fill={color} stroke="#ffffff" strokeWidth="2" />
              )}
              {r.phase === 'after' && (
                <rect
                  x={cx - 5}
                  y={cy - 5}
                  width={10}
                  height={10}
                  rx={2}
                  fill={color}
                  stroke="#ffffff"
                  strokeWidth="2"
                />
              )}
              {r.phase === 'recovery' && (
                <polygon
                  points={`${cx},${cy - 6} ${cx + 6},${cy + 5} ${cx - 6},${cy + 5}`}
                  fill={color}
                  stroke="#ffffff"
                  strokeWidth="1.5"
                />
              )}
              {(ordered.length <= 9 || i % 2 === 0 || i === ordered.length - 1) && (
                <text
                  x={cx}
                  y={height - 10}
                  textAnchor="middle"
                  className="fill-slate-400 text-[9px]"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {new Date(r.timestamp).toLocaleTimeString('tr-TR', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {/* Accessible shape + color legend */}
      <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-slate-900 inline-block" />
          {PHASE_META.before.label}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-[2px] bg-red-600 inline-block" />
          {PHASE_META.after.label}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="w-0 h-0 inline-block"
            style={{
              borderLeft: '5px solid transparent',
              borderRight: '5px solid transparent',
              borderBottom: '9px solid #059669',
            }}
          />
          {PHASE_META.recovery.label}
        </span>
      </div>
    </div>
  );
};
