import React from 'react';
import { Pollutant } from '../data/pollutants';
import { formatConc, SimulationResult } from '../utils/simulation';

interface ConcentrationChartProps {
  pollutant: Pollutant;
  result: SimulationResult;
}

export const ConcentrationChart: React.FC<ConcentrationChartProps> = ({
  pollutant,
  result,
}) => {
  const width = 560;
  const height = 190;
  const padL = 62;
  const padR = 20;
  const padT = 18;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxDataVal = Math.max(
    pollutant.standardValue * 1.4,
    ...result.profile.map((p) =>
      Math.max(p.riverConc, p.groundwaterConc, p.tapConc)
    )
  );
  // Slight headroom so top line never clips
  const yMax = maxDataVal * 1.12;

  const xOf = (km: number) => padL + (km / 25) * plotW;
  const yOf = (val: number) => padT + plotH - (Math.min(val, yMax) / yMax) * plotH;

  const toPath = (selector: (p: (typeof result.profile)[number]) => number) =>
    result.profile
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${xOf(p.km).toFixed(1)} ${yOf(selector(p)).toFixed(1)}`)
      .join(' ');

  const stdY = yOf(pollutant.standardValue);
  const intakeX = xOf(10);

  const yTicks = [0, yMax * 0.5, yMax];
  const xTicks = [0, 5, 10, 15, 20, 25];

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2 mb-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            流下距離による濃度推移（0–25 km）
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {pollutant.standardLabel} との比較 · 取水地点は 10 km を想定
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block w-3 h-0.5"
              style={{ backgroundColor: pollutant.color }}
            />
            河川水
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block w-3 h-0.5 bg-sky-600" />
            給水（処理後）
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block w-3 h-0.5 border-t border-dashed border-slate-500" />
            地下水
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block w-3 h-0.5 border-t border-dashed border-red-600" />
            基準値
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto block"
        role="img"
        aria-label="流下距離と濃度のグラフ"
      >
        {/* Horizontal grid lines */}
        {yTicks.map((tick, idx) => {
          const y = yOf(tick);
          return (
            <g key={idx}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke="#E2E8F0"
                strokeWidth="1"
              />
              <text
                x={padL - 8}
                y={y + 3.5}
                textAnchor="end"
                className="text-[10px] font-mono fill-slate-500"
              >
                {tick === 0
                  ? '0'
                  : pollutant.unit === 'ng/L'
                  ? Math.round(tick)
                  : tick >= 1
                  ? tick.toFixed(1)
                  : tick.toFixed(3)}
              </text>
            </g>
          );
        })}

        {/* Vertical axis ticks */}
        {xTicks.map((km) => {
          const x = xOf(km);
          return (
            <g key={km}>
              <line
                x1={x}
                y1={padT + plotH}
                x2={x}
                y2={padT + plotH + 4}
                stroke="#94A3B8"
                strokeWidth="1"
              />
              <text
                x={x}
                y={padT + plotH + 17}
                textAnchor="middle"
                className="text-[10px] font-mono fill-slate-500"
              >
                {km} km
              </text>
            </g>
          );
        })}

        {/* Intake marker at 10 km */}
        <line
          x1={intakeX}
          y1={padT}
          x2={intakeX}
          y2={padT + plotH}
          stroke="#CBD5E1"
          strokeWidth="1"
          strokeDasharray="2 3"
        />
        <text
          x={intakeX + 4}
          y={padT + 10}
          className="text-[9px] fill-slate-500"
        >
          取水地点 (10km)
        </text>

        {/* Reference standard line */}
        <line
          x1={padL}
          y1={stdY}
          x2={width - padR}
          y2={stdY}
          stroke="#DC2626"
          strokeWidth="1.25"
          strokeDasharray="5 4"
        />
        <text
          x={width - padR - 4}
          y={stdY - 4}
          textAnchor="end"
          className="text-[9.5px] font-mono fill-red-700"
        >
          基準 {formatConc(pollutant.standardValue, pollutant.unit)}
        </text>

        {/* Curves */}
        <path
          d={toPath((p) => p.groundwaterConc)}
          fill="none"
          stroke="#64748B"
          strokeWidth="1.6"
          strokeDasharray="4 3"
        />
        <path
          d={toPath((p) => p.riverConc)}
          fill="none"
          stroke={pollutant.color}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d={toPath((p) => p.tapConc)}
          fill="none"
          stroke="#0284C7"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />

        {/* Highlight data points at intake (10km) */}
        <circle
          cx={intakeX}
          cy={yOf(result.intakeRiverConc)}
          r="3.8"
          fill={pollutant.color}
          stroke="#FFFFFF"
          strokeWidth="1.2"
        />
        <circle
          cx={intakeX}
          cy={yOf(result.tapWaterConc)}
          r="3.8"
          fill="#0284C7"
          stroke="#FFFFFF"
          strokeWidth="1.2"
        />

        {/* Axis label */}
        <text
          x={14}
          y={padT + plotH / 2}
          textAnchor="middle"
          transform={`rotate(-90 14 ${padT + plotH / 2})`}
          className="text-[10px] font-mono fill-slate-500"
        >
          濃度 ({pollutant.unit})
        </text>
      </svg>
    </div>
  );
};
