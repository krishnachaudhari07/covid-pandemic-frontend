import React, { useMemo, useState } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { INITIAL_WARDS } from '../data/projectData';
import { optimizeHospitalResources } from '../lib/pandemicModels';

export const ResourceAllocator: React.FC = () => {
  const [surgeMultiplier, setSurgeMultiplier] = useState<number>(1.05);
  const [reserveBufferPct, setReserveBufferPct] = useState<number>(15);
  const [spikeWardId, setSpikeWardId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'optimized' | 'unbalanced'>('optimized');

  const optimization = useMemo(
    () =>
      optimizeHospitalResources(
        INITIAL_WARDS,
        surgeMultiplier,
        spikeWardId,
        reserveBufferPct
      ),
    [surgeMultiplier, spikeWardId, reserveBufferPct]
  );

  const statusColor = (status: 'Nominal' | 'Elevated' | 'Critical') => {
    if (status === 'Critical') return 'text-rose-700';
    if (status === 'Elevated') return 'text-amber-700';
    return 'text-teal-700';
  };

  const statusGlyph = (status: 'Nominal' | 'Elevated' | 'Critical') => {
    if (status === 'Critical') return '✖';
    if (status === 'Elevated') return '▲';
    return '●';
  };

  return (
    <section id="resource-allocator" className="scroll-mt-24 py-12 border-t border-rose-200/70">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-mono text-rose-700 tracking-wide mb-1.5">
            05 · Smart Resource Allocation & Hospital Infrastructure
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            AI Municipal ICU, Ventilator & Medical Oxygen Allocator
          </h2>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl mt-2">
            Balances unequal district surges by computing automated inter-hospital transfers of idle ventilators, ICU beds, and oxygen reserves while safeguarding local safety buffers.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-white rounded-lg border border-rose-200 shrink-0 self-start">
          <button
            type="button"
            onClick={() => setViewMode('unbalanced')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'unbalanced'
                ? 'bg-rose-700 text-white'
                : 'text-slate-700 hover:bg-rose-50'
            }`}
          >
            Unbalanced Baseline
          </button>
          <button
            type="button"
            onClick={() => setViewMode('optimized')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'optimized'
                ? 'bg-rose-700 text-white'
                : 'text-slate-700 hover:bg-rose-50'
            }`}
          >
            AI-Reallocated Network
          </button>
        </div>
      </div>

      {/* Control Strip */}
      <div className="bg-white border border-rose-200/80 rounded-xl p-5 mb-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-4">
          <div className="flex justify-between text-xs mb-1.5">
            <label htmlFor="surge-mult" className="font-medium text-slate-700">
              Citywide Demand Surge
            </label>
            <span className="font-mono tabular-nums font-semibold text-slate-900">
              {surgeMultiplier.toFixed(2)}×
            </span>
          </div>
          <input
            id="surge-mult"
            type="range"
            min={0.8}
            max={1.45}
            step={0.05}
            value={surgeMultiplier}
            onChange={(e) => setSurgeMultiplier(parseFloat(e.target.value))}
            className="w-full cursor-pointer"
          />
        </div>

        <div className="md:col-span-4">
          <div className="flex justify-between text-xs mb-1.5">
            <label htmlFor="reserve-buf" className="font-medium text-slate-700">
              Protected Hospital Safety Buffer
            </label>
            <span className="font-mono tabular-nums font-semibold text-slate-900">
              {reserveBufferPct}%
            </span>
          </div>
          <input
            id="reserve-buf"
            type="range"
            min={5}
            max={30}
            step={5}
            value={reserveBufferPct}
            onChange={(e) => setReserveBufferPct(parseInt(e.target.value, 10))}
            className="w-full cursor-pointer"
          />
        </div>

        <div className="md:col-span-4 flex items-center justify-between md:justify-end gap-4 border-t md:border-t-0 pt-3 md:pt-0 border-slate-100">
          <div className="text-right">
            <div className="text-xs text-slate-500">Critical Shortage Wards</div>
            <div className="font-mono tabular-nums text-sm font-semibold text-slate-900">
              {optimization.criticalPreCount} pre{' '}
              <span className="text-slate-400">→</span>{' '}
              <span className={optimization.criticalPostCount === 0 ? 'text-teal-700' : 'text-rose-700'}>
                {optimization.criticalPostCount} post-AI
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setSurgeMultiplier(1.05);
              setReserveBufferPct(15);
              setSpikeWardId(null);
              setViewMode('optimized');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Ward Allocation Table */}
        <div className="lg:col-span-8 bg-white border border-rose-200/80 rounded-xl p-6 overflow-x-auto">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h3 className="text-sm font-semibold text-slate-900">
              Municipal Hospital Network Capacity
            </h3>
            <span className="text-xs text-slate-500">
              Click “Inject Spike” on any facility to simulate a sudden cluster outbreak
            </span>
          </div>

          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2.5 pr-3 font-medium">Facility & Zone</th>
                <th className="py-2.5 px-3 font-medium">ICU (Sup / Dem)</th>
                <th className="py-2.5 px-3 font-medium">Ventilators</th>
                <th className="py-2.5 px-3 font-medium">Oxygen (L/min)</th>
                <th className="py-2.5 px-3 font-medium">Status</th>
                <th className="py-2.5 pl-3 font-medium text-right">Stress Test</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {optimization.wards.map((ward) => {
                const icuSup =
                  viewMode === 'optimized' ? ward.optimizedIcuSupply : ward.icuSupply;
                const ventSup =
                  viewMode === 'optimized' ? ward.optimizedVentSupply : ward.ventilatorSupply;
                const o2Sup =
                  viewMode === 'optimized' ? ward.optimizedOxygenSupply : ward.oxygenSupplyLpm;
                const status = viewMode === 'optimized' ? ward.postStatus : ward.preStatus;
                const isSpiked = spikeWardId === ward.id;

                return (
                  <tr key={ward.id} className="align-middle">
                    <td className="py-3 pr-3">
                      <div className="font-semibold text-slate-900">{ward.name}</div>
                      <div className="text-[11px] text-slate-500">{ward.district}</div>
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums">
                      <span
                        className={`font-semibold ${
                          icuSup < ward.icuDemand ? 'text-rose-700' : 'text-slate-900'
                        }`}
                      >
                        {icuSup}
                      </span>{' '}
                      <span className="text-slate-400">/ {ward.icuDemand}</span>
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums">
                      <span
                        className={`font-semibold ${
                          ventSup < ward.ventilatorDemand ? 'text-rose-700' : 'text-slate-900'
                        }`}
                      >
                        {ventSup}
                      </span>{' '}
                      <span className="text-slate-400">/ {ward.ventilatorDemand}</span>
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums">
                      <span
                        className={`font-semibold ${
                          o2Sup < ward.oxygenDemandLpm ? 'text-rose-700' : 'text-slate-900'
                        }`}
                      >
                        {o2Sup}
                      </span>{' '}
                      <span className="text-slate-400">/ {ward.oxygenDemandLpm}</span>
                    </td>
                    <td className={`py-3 px-3 font-semibold whitespace-nowrap ${statusColor(status)}`}>
                      {statusGlyph(status)} {status}
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSpikeWardId(isSpiked ? null : ward.id)}
                        className={`px-2.5 py-1.5 text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap ${
                          isSpiked
                            ? 'bg-rose-50 border-rose-300 text-rose-800'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {isSpiked ? 'Clear Spike' : 'Inject +38% Spike'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* AI Transfer Manifest Panel */}
        <div className="lg:col-span-4 bg-white border border-rose-200/80 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                AI Dispatch Transfer Manifest
              </h3>
              <p className="text-xs text-slate-500">
                Unmet bed/ventilator deficit: {optimization.unmetDemandPre} →{' '}
                <span className="font-semibold text-teal-700">
                  {optimization.unmetDemandPost}
                </span>
              </p>
            </div>
            <span className="font-mono tabular-nums text-xs font-semibold text-rose-700">
              {optimization.transfers.length} routes
            </span>
          </div>

          {optimization.transfers.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">
              All facilities are within capacity thresholds—no inter-ward transfers required under current parameters.
            </p>
          ) : (
            <ul className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {optimization.transfers.map((t) => (
                <li
                  key={t.id}
                  className="p-3 bg-rose-50/40 border border-rose-200/70 rounded-lg text-xs space-y-1"
                >
                  <div className="flex items-center justify-between font-semibold text-slate-900">
                    <span>{t.resource}</span>
                    <span className="font-mono tabular-nums text-teal-700">
                      +{t.amount} units
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-600">
                    <span className="truncate">{t.fromWard}</span>
                    <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
                    <span className="truncate font-medium text-slate-800">{t.toWard}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
};
