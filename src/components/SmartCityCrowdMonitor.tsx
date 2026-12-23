import React, { useMemo, useState } from 'react';
import { computeCityZones, TimeSlot } from '../lib/pandemicModels';

export const SmartCityCrowdMonitor: React.FC = () => {
  const [timeSlot, setTimeSlot] = useState<TimeSlot>('morning');
  const [aiReroutingActive, setAiReroutingActive] = useState<boolean>(true);
  const [selectedZoneId, setSelectedZoneId] = useState<string>('rail');

  const zones = useMemo(
    () => computeCityZones(timeSlot, aiReroutingActive),
    [timeSlot, aiReroutingActive]
  );

  const selectedZone = zones.find((z) => z.id === selectedZoneId) || zones[0];
  const criticalCount = zones.filter((z) => z.status === 'Critical').length;
  const avgCompliance = Math.round(
    zones.reduce((acc, z) => acc + z.compliancePct, 0) / zones.length
  );

  const zoneFill = (status: 'Nominal' | 'Elevated' | 'Critical') => {
    if (status === 'Critical') return '#DC2626';
    if (status === 'Elevated') return '#D97706';
    return '#0D9488';
  };

  const zoneStatusLabel = (status: 'Nominal' | 'Elevated' | 'Critical') => {
    if (status === 'Critical') return '✖ Overcrowded';
    if (status === 'Elevated') return '▲ Elevated';
    return '● Safe Density';
  };

  return (
    <section id="smart-city" className="scroll-mt-24 py-12 border-t border-rose-200/70">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-mono text-rose-700 tracking-wide mb-1.5">
            06 · SDG 11 Disaster-Resilient Smart Cities
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            AI Urban Crowd Monitoring & Dynamic Transit Rerouting
          </h2>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl mt-2">
            Privacy-preserving edge computer vision tracks pedestrian density across public spaces and triggers automated transit dispersion and HVAC ventilation boosts before super-spreading congestion forms.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0 self-start">
          <div className="flex items-center gap-1 p-1 bg-white rounded-lg border border-rose-200">
            {(
              [
                ['morning', 'Morning Rush'],
                ['midday', 'Midday'],
                ['evening', 'Evening Peak'],
              ] as const
            ).map(([slot, label]) => (
              <button
                key={slot}
                type="button"
                onClick={() => setTimeSlot(slot)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  timeSlot === slot
                    ? 'bg-rose-700 text-white'
                    : 'text-slate-700 hover:bg-rose-50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setAiReroutingActive((prev) => !prev)}
            className={`px-4 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              aiReroutingActive
                ? 'bg-teal-700 border-teal-700 text-white hover:bg-teal-800'
                : 'bg-white border-rose-200 text-slate-700 hover:bg-rose-50'
            }`}
          >
            {aiReroutingActive ? 'AI Rerouting: Active' : 'AI Rerouting: Off'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Interactive City Grid SVG */}
        <div className="lg:col-span-7 bg-white border border-rose-200/80 rounded-xl p-6 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="font-semibold text-slate-900">
              Municipal Spatial Telemetry Grid (Click any node to inspect)
            </span>
            <div className="font-mono tabular-nums text-slate-600">
              Distancing Compliance:{' '}
              <span className="font-semibold text-slate-900">{avgCompliance}%</span>
              <span className="mx-2 text-slate-300">·</span>
              Congestion Zones:{' '}
              <span className={criticalCount > 0 ? 'font-semibold text-rose-700' : 'font-semibold text-teal-700'}>
                {criticalCount}
              </span>
            </div>
          </div>

          <div className="w-full bg-slate-50 border border-slate-200 rounded-lg overflow-hidden">
            <svg
              viewBox="0 0 640 320"
              className="w-full h-auto select-none"
              role="img"
              aria-label="Interactive smart city urban crowd monitoring schematic"
            >
              {/* Subtle Street Grid */}
              {[80, 160, 240].map((y) => (
                <line key={y} x1="0" y1={y} x2="640" y2={y} stroke="#E2E8F0" strokeWidth="1" />
              ))}
              {[128, 256, 384, 512].map((x) => (
                <line key={x} x1={x} y1="0" x2={x} y2="320" stroke="#E2E8F0" strokeWidth="1" />
              ))}

              {/* Transit Corridors */}
              <g
                stroke={aiReroutingActive ? '#0D9488' : '#CBD5E1'}
                strokeWidth={aiReroutingActive ? '2.2' : '1.5'}
                strokeDasharray={aiReroutingActive ? '5 4' : undefined}
              >
                <line x1="110" y1="95" x2="310" y2="75" />
                <line x1="310" y1="75" x2="505" y2="105" />
                <line x1="110" y1="95" x2="165" y2="235" />
                <line x1="165" y1="235" x2="360" y2="225" />
                <line x1="360" y1="225" x2="530" y2="240" />
                <line x1="310" y1="75" x2="360" y2="225" />
                <line x1="505" y1="105" x2="530" y2="240" />
              </g>

              {zones.map((zone) => {
                const color = zoneFill(zone.status);
                const isSelected = zone.id === selectedZone.id;
                const radius = Math.min(34, Math.max(18, Math.round(zone.densityPerSqm * 11)));
                return (
                  <g
                    key={zone.id}
                    onClick={() => setSelectedZoneId(zone.id)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={zone.x}
                      cy={zone.y}
                      r={radius}
                      fill={color}
                      fillOpacity={0.14}
                      stroke={isSelected ? '#0F172A' : color}
                      strokeWidth={isSelected ? 2.5 : 1.5}
                    />
                    <circle cx={zone.x} cy={zone.y} r="6" fill={color} />
                    <text
                      x={zone.x}
                      y={zone.y - radius - 8}
                      textAnchor="middle"
                      className="fill-slate-800 text-[11px] font-semibold"
                    >
                      {zone.name}
                    </text>
                    <text
                      x={zone.x}
                      y={zone.y + radius + 14}
                      textAnchor="middle"
                      className="fill-slate-600 font-mono text-[10px]"
                    >
                      {zone.densityPerSqm.toFixed(2)} p/m²
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
            <div className="flex items-center gap-4">
              <span className="text-teal-700 font-medium">● Safe (&lt; 1.35 p/m²)</span>
              <span className="text-amber-700 font-medium">▲ Elevated (1.35–1.99)</span>
              <span className="text-rose-700 font-medium">✖ Overcrowded (≥ 2.00)</span>
            </div>
            <span>Edge-processed anonymous crowd counts · Zero PII stored</span>
          </div>
        </div>

        {/* Selected Zone Inspector + Zone List */}
        <div className="lg:col-span-5 bg-white border border-rose-200/80 rounded-xl p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <div className="text-xs text-slate-500">{selectedZone.zoneType}</div>
                <h3 className="text-lg font-semibold text-slate-900 mt-0.5">
                  {selectedZone.name}
                </h3>
              </div>
              <span
                className={`text-xs font-semibold whitespace-nowrap ${
                  selectedZone.status === 'Critical'
                    ? 'text-rose-700'
                    : selectedZone.status === 'Elevated'
                      ? 'text-amber-700'
                      : 'text-teal-700'
                }`}
              >
                {zoneStatusLabel(selectedZone.status)}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <div className="text-[11px] text-slate-500">Crowd Density</div>
                <div className="text-lg font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                  {selectedZone.densityPerSqm.toFixed(2)}
                </div>
                <div className="text-[11px] font-mono text-slate-400">persons / m²</div>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <div className="text-[11px] text-slate-500">Distancing</div>
                <div className="text-lg font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                  {selectedZone.compliancePct}%
                </div>
                <div className="text-[11px] font-mono text-slate-400">2m spacing</div>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <div className="text-[11px] text-slate-500">Ventilation</div>
                <div className="text-lg font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                  {selectedZone.airChangesPerHour} ACH
                </div>
                <div className="text-[11px] font-mono text-slate-400">HEPA cycles/hr</div>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="text-xs font-semibold text-slate-900 mb-1">
                Active Smart-City Response Protocol
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{selectedZone.aiAction}</p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <div className="text-xs font-medium text-slate-500 mb-2">All Monitored Zones</div>
            <div className="grid grid-cols-2 gap-2">
              {zones.map((z) => (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => setSelectedZoneId(z.id)}
                  className={`px-3 py-2 text-xs rounded-lg border text-left transition-colors flex items-center justify-between gap-2 ${
                    z.id === selectedZone.id
                      ? 'bg-rose-50 border-rose-600 text-rose-900 font-semibold'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-rose-50/40'
                  }`}
                >
                  <span className="truncate">{z.name}</span>
                  <span className="font-mono tabular-nums text-[11px] shrink-0">
                    {z.densityPerSqm.toFixed(1)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
