import React, { useMemo, useState } from 'react';

type RolloutStrategy = 'risk-first' | 'hotspot-ring' | 'uniform';

interface StrategyProfile {
  id: RolloutStrategy;
  label: string;
  mortalityReductionMultiplier: number;
  transmissionMultiplier: number;
  coldChainWastagePct: number;
  description: string;
}

const STRATEGIES: Record<RolloutStrategy, StrategyProfile> = {
  'risk-first': {
    id: 'risk-first',
    label: 'AI Risk-Stratified (Elderly + Comorbid)',
    mortalityReductionMultiplier: 1.32,
    transmissionMultiplier: 1.05,
    coldChainWastagePct: 1.9,
    description:
      'Prioritizes adults aged 60+, healthcare staff, and high-risk chronic patients flagged by clinical EHR risk models to collapse severe hospitalization rates rapidly.',
  },
  'hotspot-ring': {
    id: 'hotspot-ring',
    label: 'AI Hotspot Ring Vaccination',
    mortalityReductionMultiplier: 1.15,
    transmissionMultiplier: 1.36,
    coldChainWastagePct: 2.4,
    description:
      'Routes mobile vaccination units dynamically into emerging wastewater and mobility clusters to break viral transmission chains before citywide spread.',
  },
  uniform: {
    id: 'uniform',
    label: 'Unprioritized First-Come Rollout',
    mortalityReductionMultiplier: 0.85,
    transmissionMultiplier: 0.85,
    coldChainWastagePct: 14.8,
    description:
      'Conventional age-agnostic queue without AI demand forecasting, leading to higher cold-chain spoilage and slower severe-outcome protection.',
  },
};

const VACCINATION_AI_PILLARS = [
  {
    step: '01',
    title: 'In-Silico Antigen & Variant Prediction',
    detail:
      'Deep-learning protein folding and epitope models screen spike-protein mutations weeks ahead of wet-lab synthesis to accelerate mRNA booster updates.',
  },
  {
    step: '02',
    title: 'Precision Cohort Prioritization',
    detail:
      'Risk classifiers rank vulnerable cohorts and high-contact transit workers so limited initial vaccine batches save the highest number of life-years.',
  },
  {
    step: '03',
    title: 'Smart Cold-Chain & Vial Forecasting',
    detail:
      'IoT thermal telemetry and clinic-attendance ML cut multi-dose vial spoilage from ~15% down to under 2.5% across rural and urban immunization hubs.',
  },
  {
    step: '04',
    title: 'Post-Rollout Breakthrough Surveillance',
    detail:
      'Automated adverse-event clustering and genomic breakthrough tracking verify real-world immunity durability across variants.',
  },
];

export const VaccinationStrategyPanel: React.FC = () => {
  const [strategy, setStrategy] = useState<RolloutStrategy>('risk-first');
  const [r0Variant, setR0Variant] = useState<number>(3.5);
  const [vaccineEfficacyPct, setVaccineEfficacyPct] = useState<number>(82);
  const [dailyDosesPer100k, setDailyDosesPer100k] = useState<number>(1100);

  const metrics = useMemo(() => {
    const profile = STRATEGIES[strategy];
    const eff = vaccineEfficacyPct / 100;
    const rawHerdPct = ((1 - 1 / r0Variant) / Math.max(0.35, eff)) * 100;
    const herdThresholdPct = Math.min(98, Math.max(25, Math.round(rawHerdPct * 10) / 10));

    const effectiveDailyRate =
      (dailyDosesPer100k / 100000) * 100 * (1 - profile.coldChainWastagePct / 100);

    const daysToThreshold = Math.min(
      365,
      Math.max(18, Math.round(herdThresholdPct / Math.max(0.2, effectiveDailyRate)))
    );

    const severeCasesPreventedPct = Math.min(
      94,
      Math.round(eff * 72 * profile.mortalityReductionMultiplier)
    );

    // Build 120-day immunization protection curve
    const points: Array<{ day: number; aiProtection: number; baselineProtection: number }> = [];
    for (let d = 0; d <= 120; d += 4) {
      const covAi = Math.min(95, d * effectiveDailyRate);
      const covBase = Math.min(95, d * ((dailyDosesPer100k / 100000) * 100 * 0.85));

      const aiProt = Math.min(
        96,
        Math.round(covAi * eff * profile.mortalityReductionMultiplier * 10) / 10
      );
      const baseProt = Math.min(96, Math.round(covBase * eff * 0.85 * 10) / 10);
      points.push({ day: d, aiProtection: aiProt, baselineProtection: baseProt });
    }

    return {
      profile,
      herdThresholdPct,
      daysToThreshold,
      severeCasesPreventedPct,
      points,
    };
  }, [strategy, r0Variant, vaccineEfficacyPct, dailyDosesPer100k]);

  const w = 680;
  const h = 250;
  const pad = { top: 20, right: 20, bottom: 34, left: 50 };
  const pw = w - pad.left - pad.right;
  const ph = h - pad.top - pad.bottom;

  const xPos = (day: number) => pad.left + (day / 120) * pw;
  const yPos = (pct: number) => pad.top + ph - (pct / 100) * ph;

  const aiLine = metrics.points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xPos(p.day).toFixed(1)} ${yPos(p.aiProtection).toFixed(1)}`)
    .join(' ');
  const baseLine = metrics.points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xPos(p.day).toFixed(1)} ${yPos(p.baselineProtection).toFixed(1)}`)
    .join(' ');

  return (
    <section id="vaccination-drive" className="scroll-mt-24 py-12 border-t border-rose-200/70">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-mono text-rose-700 tracking-wide mb-1.5">
            04 · Vaccination & Immunization Intelligence
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            AI-Guided Vaccination Rollout & Herd Immunity Planner
          </h2>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl mt-2">
            Vaccination is the decisive long-term shield against recurring coronavirus waves. AI accelerates antigen design, prioritizes high-risk cohorts, and eliminates cold-chain wastage.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-white rounded-lg border border-rose-200 shrink-0 self-start">
          {(Object.keys(STRATEGIES) as RolloutStrategy[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setStrategy(key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                strategy === key
                  ? 'bg-rose-700 text-white'
                  : 'text-slate-700 hover:bg-rose-50'
              }`}
            >
              {key === 'risk-first'
                ? 'AI Risk-First'
                : key === 'hotspot-ring'
                  ? 'Hotspot Ring'
                  : 'Unprioritized'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Controls */}
        <div className="lg:col-span-5 bg-white border border-rose-200/80 rounded-xl p-6 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">{metrics.profile.label}</h3>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                {metrics.profile.description}
              </p>
            </div>

            <div className="space-y-4 pt-4 border-t border-slate-100">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label htmlFor="vax-r0" className="font-medium text-slate-700">
                    Circulating Variant R₀
                  </label>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {r0Variant.toFixed(1)}
                  </span>
                </div>
                <input
                  id="vax-r0"
                  type="range"
                  min={2.0}
                  max={6.0}
                  step={0.1}
                  value={r0Variant}
                  onChange={(e) => setR0Variant(parseFloat(e.target.value))}
                  className="w-full cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label htmlFor="vax-eff" className="font-medium text-slate-700">
                    Vaccine Efficacy (Severe Disease / Spread)
                  </label>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {vaccineEfficacyPct}%
                  </span>
                </div>
                <input
                  id="vax-eff"
                  type="range"
                  min={55}
                  max={95}
                  step={1}
                  value={vaccineEfficacyPct}
                  onChange={(e) => setVaccineEfficacyPct(parseInt(e.target.value, 10))}
                  className="w-full cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label htmlFor="vax-rate" className="font-medium text-slate-700">
                    Daily Administration Rate (per 100k)
                  </label>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {dailyDosesPer100k.toLocaleString()} doses/day
                  </span>
                </div>
                <input
                  id="vax-rate"
                  type="range"
                  min={400}
                  max={2200}
                  step={100}
                  value={dailyDosesPer100k}
                  onChange={(e) => setDailyDosesPer100k(parseInt(e.target.value, 10))}
                  className="w-full cursor-pointer"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-100">
            <div>
              <div className="text-[11px] text-slate-500">Herd Threshold</div>
              <div className="text-lg font-semibold font-mono tabular-nums text-slate-900">
                {metrics.herdThresholdPct}%
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500">Target Reached</div>
              <div className="text-lg font-semibold font-mono tabular-nums text-rose-700">
                {metrics.daysToThreshold} days
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500">Vial Spoilage</div>
              <div className="text-lg font-semibold font-mono tabular-nums text-teal-700">
                {metrics.profile.coldChainWastagePct}%
              </div>
            </div>
          </div>
        </div>

        {/* Right Immunization Curve + 4 AI Pillars */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          <div className="bg-white border border-rose-200/80 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Severe Hospitalization Protection Over 120-Day Drive
                </h3>
                <p className="text-xs text-slate-500">
                  Estimated severe outcomes prevented:{' '}
                  <span className="font-mono font-semibold text-teal-700">
                    {metrics.severeCasesPreventedPct}%
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs">
                <span className="flex items-center gap-1.5 text-slate-800 font-medium">
                  <span className="w-4 border-t-2 border-rose-700 inline-block" /> Selected Rollout
                </span>
                <span className="flex items-center gap-1.5 text-slate-500">
                  <span className="w-4 border-t-2 border-dashed border-slate-400 inline-block" /> Unprioritized
                </span>
              </div>
            </div>

            <svg
              viewBox={`0 0 ${w} ${h}`}
              className="w-full h-auto select-none"
              role="img"
              aria-label="Vaccination protection curve comparing prioritized vs unprioritized rollout"
            >
              {[0, 25, 50, 75, 100].map((pct) => {
                const y = yPos(pct);
                return (
                  <g key={pct}>
                    <line x1={pad.left} y1={y} x2={w - pad.right} y2={y} stroke="#F1F5F9" strokeWidth="1" />
                    <text
                      x={pad.left - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-slate-400 font-mono text-[10px]"
                    >
                      {pct}%
                    </text>
                  </g>
                );
              })}

              {[0, 30, 60, 90, 120].map((d) => (
                <text
                  key={d}
                  x={xPos(d)}
                  y={h - 10}
                  textAnchor="middle"
                  className="fill-slate-500 font-mono text-[10px]"
                >
                  Day {d}
                </text>
              ))}

              <line
                x1={pad.left}
                y1={yPos(metrics.herdThresholdPct)}
                x2={w - pad.right}
                y2={yPos(metrics.herdThresholdPct)}
                stroke="#0D9488"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
              <text
                x={w - pad.right - 4}
                y={yPos(metrics.herdThresholdPct) - 6}
                textAnchor="end"
                className="fill-teal-700 font-mono text-[10px]"
              >
                Herd Immunity Target ({metrics.herdThresholdPct}%)
              </text>

              <path d={baseLine} fill="none" stroke="#94A3B8" strokeWidth="2" strokeDasharray="5 4" />
              <path d={aiLine} fill="none" stroke="#BE123C" strokeWidth="2.75" />
            </svg>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {VACCINATION_AI_PILLARS.map((pillar) => (
              <div
                key={pillar.step}
                className="bg-white border border-rose-200/80 rounded-xl p-4 space-y-1.5"
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-rose-700">
                    {pillar.step}.
                  </span>
                  <h4 className="text-xs font-semibold text-slate-900">{pillar.title}</h4>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{pillar.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
