import React, { useEffect, useMemo, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { SeirParams, simulateSeirComparison } from '../lib/pandemicModels';

interface Preset {
  id: string;
  label: string;
  params: SeirParams;
}

const PRESETS: Preset[] = [
  {
    id: 'early-ai',
    label: 'AI Early Warning',
    params: { r0: 3.1, aiLeadDays: 16, compliancePct: 72, vaccinationPct: 55 },
  },
  {
    id: 'delta-surge',
    label: 'High-Severity Surge',
    params: { r0: 4.2, aiLeadDays: 12, compliancePct: 64, vaccinationPct: 40 },
  },
  {
    id: 'omicron-fast',
    label: 'Rapid Transmission',
    params: { r0: 5.1, aiLeadDays: 18, compliancePct: 78, vaccinationPct: 68 },
  },
  {
    id: 'unprepared',
    label: 'Minimal AI Lead',
    params: { r0: 3.4, aiLeadDays: 2, compliancePct: 35, vaccinationPct: 20 },
  },
];

export const OutbreakSimulator: React.FC = () => {
  const [params, setParams] = useState<SeirParams>(PRESETS[0].params);
  const [activePreset, setActivePreset] = useState<string>('early-ai');
  const [metricView, setMetricView] = useState<'infected' | 'icu'>('infected');
  const [currentDay, setCurrentDay] = useState<number>(120);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [hoverDay, setHoverDay] = useState<number | null>(null);

  const summary = useMemo(() => simulateSeirComparison(params), [params]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setCurrentDay((prev) => {
        if (prev >= 120) {
          setIsPlaying(false);
          return 120;
        }
        return prev + 2;
      });
    }, 65);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const applyPreset = (preset: Preset) => {
    setActivePreset(preset.id);
    setParams(preset.params);
    setCurrentDay(120);
    setIsPlaying(false);
  };

  const updateParam = <K extends keyof SeirParams>(key: K, value: number) => {
    setActivePreset('custom');
    setParams((prev) => ({ ...prev, [key]: value }));
  };

  // Chart dimensions
  const width = 760;
  const height = 340;
  const pad = { top: 24, right: 24, bottom: 40, left: 64 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxY = useMemo(() => {
    if (metricView === 'icu') {
      const peakIcu = Math.max(
        ...summary.points.map((p) => Math.max(p.baselineIcu, p.aiIcu)),
        summary.icuCapacity * 1.2
      );
      return Math.ceil(peakIcu / 200) * 200;
    }
    const peakInf = Math.max(
      ...summary.points.map((p) => Math.max(p.baselineI, p.aiI)),
      4000
    );
    return Math.ceil(peakInf / 2000) * 2000;
  }, [summary, metricView]);

  const xScale = (day: number) => pad.left + (day / 120) * plotW;
  const yScale = (val: number) => pad.top + plotH - (val / maxY) * plotH;

  const visiblePoints = summary.points.slice(0, currentDay + 1);

  const buildPath = (accessor: (p: (typeof summary.points)[number]) => number) =>
    visiblePoints
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${xScale(p.day).toFixed(1)} ${yScale(accessor(p)).toFixed(1)}`)
      .join(' ');

  const buildAreaPath = (accessor: (p: (typeof summary.points)[number]) => number) => {
    if (visiblePoints.length === 0) return '';
    const line = buildPath(accessor);
    const last = visiblePoints[visiblePoints.length - 1];
    const first = visiblePoints[0];
    return `${line} L ${xScale(last.day).toFixed(1)} ${yScale(0).toFixed(1)} L ${xScale(first.day).toFixed(1)} ${yScale(0).toFixed(1)} Z`;
  };

  const baselinePath = buildPath((p) => (metricView === 'icu' ? p.baselineIcu : p.baselineI));
  const aiPath = buildPath((p) => (metricView === 'icu' ? p.aiIcu : p.aiI));
  const aiAreaPath = buildAreaPath((p) => (metricView === 'icu' ? p.aiIcu : p.aiI));

  const inspectedDay = hoverDay !== null ? hoverDay : currentDay;
  const inspectedPoint = summary.points[Math.min(120, Math.max(0, inspectedDay))];

  const handleSvgMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    const rawDay = Math.round(((relX - pad.left) / plotW) * 120);
    if (rawDay >= 0 && rawDay <= currentDay) {
      setHoverDay(rawDay);
    } else {
      setHoverDay(null);
    }
  };

  return (
    <section id="outbreak-model" className="scroll-mt-24 py-12 border-t border-rose-200/70">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-mono text-rose-700 tracking-wide mb-1.5">
            01 · Predictive Modeling & Outbreak Tracking
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            AI-Enhanced SEIR Epidemic Trajectory Simulator
          </h2>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl mt-2">
            Compares a delayed reactive response against an AI early-warning system that detects anomalous wastewater and mobility spikes days before clinical hospitalizations surge.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-white rounded-lg border border-rose-200 shrink-0 self-start">
          <button
            type="button"
            onClick={() => setMetricView('infected')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              metricView === 'infected'
                ? 'bg-rose-700 text-white'
                : 'text-slate-700 hover:bg-rose-50'
            }`}
          >
            Active Infections
          </button>
          <button
            type="button"
            onClick={() => setMetricView('icu')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              metricView === 'icu'
                ? 'bg-rose-700 text-white'
                : 'text-slate-700 hover:bg-rose-50'
            }`}
          >
            ICU Bed Demand
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Control Column */}
        <div className="lg:col-span-4 bg-white border border-rose-200/80 rounded-xl p-6 flex flex-col justify-between gap-6">
          <div className="space-y-6">
            <div>
              <div className="text-xs font-medium text-slate-500 mb-2.5">Scenario Presets</div>
              <div className="grid grid-cols-2 gap-2">
                {PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className={`px-3 py-2 text-xs font-medium rounded-lg border text-left transition-colors whitespace-nowrap truncate ${
                      activePreset === preset.id
                        ? 'bg-rose-50 border-rose-600 text-rose-900'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-rose-50/40'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-5 pt-4 border-t border-slate-100">
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <label htmlFor="slider-r0" className="font-medium text-slate-700">
                    Reproduction Number (R₀)
                  </label>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {params.r0.toFixed(1)}
                  </span>
                </div>
                <input
                  id="slider-r0"
                  type="range"
                  min={1.4}
                  max={5.5}
                  step={0.1}
                  value={params.r0}
                  onChange={(e) => updateParam('r0', parseFloat(e.target.value))}
                  className="w-full cursor-pointer"
                />
                <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1">
                  <span>1.4 (Moderate)</span>
                  <span>5.5 (High)</span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <label htmlFor="slider-lead" className="font-medium text-slate-700">
                    AI Early-Warning Lead Time
                  </label>
                  <span className="font-mono tabular-nums font-semibold text-teal-700">
                    {params.aiLeadDays} days
                  </span>
                </div>
                <input
                  id="slider-lead"
                  type="range"
                  min={0}
                  max={21}
                  step={1}
                  value={params.aiLeadDays}
                  onChange={(e) => updateParam('aiLeadDays', parseInt(e.target.value, 10))}
                  className="w-full cursor-pointer"
                />
                <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1">
                  <span>0 d (Reactive)</span>
                  <span>21 d (Predictive)</span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <label htmlFor="slider-compliance" className="font-medium text-slate-700">
                    Targeted Containment Compliance
                  </label>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {params.compliancePct}%
                  </span>
                </div>
                <input
                  id="slider-compliance"
                  type="range"
                  min={10}
                  max={90}
                  step={2}
                  value={params.compliancePct}
                  onChange={(e) => updateParam('compliancePct', parseInt(e.target.value, 10))}
                  className="w-full cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <label htmlFor="slider-vax" className="font-medium text-slate-700">
                    Population Immunity / Vaccination
                  </label>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {params.vaccinationPct}%
                  </span>
                </div>
                <input
                  id="slider-vax"
                  type="range"
                  min={0}
                  max={85}
                  step={5}
                  value={params.vaccinationPct}
                  onChange={(e) => updateParam('vaccinationPct', parseInt(e.target.value, 10))}
                  className="w-full cursor-pointer"
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (currentDay >= 120) setCurrentDay(4);
                setIsPlaying((prev) => !prev);
              }}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-rose-700 hover:bg-rose-800 rounded-lg transition-colors whitespace-nowrap"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPlaying ? 'Pause Timeline' : 'Replay 120-Day Wave'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setCurrentDay(120);
                setHoverDay(null);
              }}
              className="px-3 py-2.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
              aria-label="Reset timeline to 120 days"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Right Visualization Stage */}
        <div className="lg:col-span-8 bg-white border border-rose-200/80 rounded-xl p-6 flex flex-col justify-between gap-5">
          {/* Legend + Live Crosshair Telemetry Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div className="flex flex-wrap items-center gap-5 text-xs">
              <div className="flex items-center gap-2">
                <span className="inline-block w-5 border-t-2 border-dashed border-rose-600" />
                <span className="text-slate-700 font-medium">
                  Unmitigated / Reactive (Day {summary.baselineTriggerDay})
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-block w-5 border-t-2 border-teal-700" />
                <span className="text-slate-900 font-semibold">
                  AI-Guided Intervention (Day {summary.aiTriggerDay})
                </span>
              </div>
              {metricView === 'icu' && (
                <div className="flex items-center gap-2">
                  <span className="inline-block w-5 border-t-2 border-dotted border-amber-600" />
                  <span className="text-amber-700 font-medium">
                    Hospital Capacity ({summary.icuCapacity} beds)
                  </span>
                </div>
              )}
            </div>

            <div className="font-mono tabular-nums text-xs text-slate-600">
              Day <span className="font-semibold text-slate-900">{inspectedPoint.day}</span>
              <span className="mx-2 text-slate-300">·</span>
              Reactive:{' '}
              <span className="font-semibold text-rose-700">
                {(metricView === 'icu' ? inspectedPoint.baselineIcu : inspectedPoint.baselineI).toLocaleString()}
              </span>
              <span className="mx-2 text-slate-300">·</span>
              AI Model:{' '}
              <span className="font-semibold text-teal-700">
                {(metricView === 'icu' ? inspectedPoint.aiIcu : inspectedPoint.aiI).toLocaleString()}
              </span>
            </div>
          </div>

          {/* Crisp SVG Chart */}
          <div className="w-full overflow-hidden">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full h-auto cursor-crosshair select-none"
              onMouseMove={handleSvgMouseMove}
              onMouseLeave={() => setHoverDay(null)}
              role="img"
              aria-label="SEIR epidemic projection chart comparing reactive vs AI-guided pandemic curves"
            >
              <defs>
                <linearGradient id="aiCurveFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0D9488" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#0D9488" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {/* Horizontal Grid Lines & Y-Axis */}
              {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                const val = Math.round(maxY * t);
                const y = yScale(val);
                return (
                  <g key={t}>
                    <line
                      x1={pad.left}
                      y1={y}
                      x2={width - pad.right}
                      y2={y}
                      stroke="#E2E8F0"
                      strokeWidth="1"
                    />
                    <text
                      x={pad.left - 10}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-slate-400 font-mono text-[11px]"
                    >
                      {val.toLocaleString()}
                    </text>
                  </g>
                );
              })}

              {/* X-Axis Ticks */}
              {[0, 30, 60, 90, 120].map((d) => {
                const x = xScale(d);
                return (
                  <g key={d}>
                    <line
                      x1={x}
                      y1={pad.top}
                      x2={x}
                      y2={height - pad.bottom}
                      stroke="#F1F5F9"
                      strokeWidth="1"
                    />
                    <text
                      x={x}
                      y={height - 14}
                      textAnchor="middle"
                      className="fill-slate-500 font-mono text-[11px]"
                    >
                      Day {d}
                    </text>
                  </g>
                );
              })}

              {/* AI Intervention Vertical Marker */}
              {summary.aiTriggerDay <= currentDay && (
                <g>
                  <line
                    x1={xScale(summary.aiTriggerDay)}
                    y1={pad.top}
                    x2={xScale(summary.aiTriggerDay)}
                    y2={height - pad.bottom}
                    stroke="#0F766E"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={xScale(summary.aiTriggerDay) + 5}
                    y={pad.top + 12}
                    className="fill-teal-700 font-mono text-[10px]"
                  >
                    AI Alert (D{summary.aiTriggerDay})
                  </text>
                </g>
              )}

              {/* ICU Threshold Line when viewing ICU Demand */}
              {metricView === 'icu' && (
                <line
                  x1={pad.left}
                  y1={yScale(summary.icuCapacity)}
                  x2={width - pad.right}
                  y2={yScale(summary.icuCapacity)}
                  stroke="#D97706"
                  strokeWidth="1.75"
                  strokeDasharray="4 4"
                />
              )}

              {/* Curves */}
              {aiAreaPath && <path d={aiAreaPath} fill="url(#aiCurveFill)" />}
              {baselinePath && (
                <path
                  d={baselinePath}
                  fill="none"
                  stroke="#E11D48"
                  strokeWidth="2.2"
                  strokeDasharray="6 4"
                />
              )}
              {aiPath && (
                <path d={aiPath} fill="none" stroke="#0F766E" strokeWidth="2.75" />
              )}

              {/* Crosshair Marker */}
              <line
                x1={xScale(inspectedPoint.day)}
                y1={pad.top}
                x2={xScale(inspectedPoint.day)}
                y2={height - pad.bottom}
                stroke="#64748B"
                strokeWidth="1"
              />
              <circle
                cx={xScale(inspectedPoint.day)}
                cy={yScale(metricView === 'icu' ? inspectedPoint.baselineIcu : inspectedPoint.baselineI)}
                r="4"
                fill="#E11D48"
                stroke="#FFFFFF"
                strokeWidth="1.5"
              />
              <circle
                cx={xScale(inspectedPoint.day)}
                cy={yScale(metricView === 'icu' ? inspectedPoint.aiIcu : inspectedPoint.aiI)}
                r="4.5"
                fill="#0F766E"
                stroke="#FFFFFF"
                strokeWidth="1.5"
              />
            </svg>
          </div>

          {/* 4-Column Quantitative Proof Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-100">
            <div>
              <div className="text-xs text-slate-500">Peak Wave Reduction</div>
              <div className="text-xl font-semibold font-mono tabular-nums text-teal-700 mt-0.5">
                -{summary.peakReductionPct}%
              </div>
              <div className="text-[11px] font-mono text-slate-400">
                {summary.peakAiI.toLocaleString()} vs {summary.peakBaselineI.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Cumulative Cases Avoided</div>
              <div className="text-xl font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                {summary.casesAvoided.toLocaleString()}
              </div>
              <div className="text-[11px] font-mono text-slate-400">per 100k residents</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">ICU Overflow Avoided</div>
              <div className="text-xl font-semibold font-mono tabular-nums text-teal-700 mt-0.5">
                {Math.max(0, summary.icuOverflowDaysBaseline - summary.icuOverflowDaysAi)} days
              </div>
              <div className="text-[11px] font-mono text-slate-400">
                {summary.icuOverflowDaysAi}d AI vs {summary.icuOverflowDaysBaseline}d reactive
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">SEIR Model Status</div>
              <div className="text-sm font-semibold text-teal-700 mt-1.5">
                ● Calibrated ODE
              </div>
              <div className="text-[11px] font-mono text-slate-400">
                σ = 0.222 · γ = 0.143
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
