import React, { useMemo, useState } from 'react';
import { CheckSquare, Download, Plus, Square } from 'lucide-react';
import { evaluateSymptomRisk, SymptomInput } from '../lib/pandemicModels';

interface PatientPreset {
  id: string;
  label: string;
  data: SymptomInput;
}

const PATIENT_PRESETS: PatientPreset[] = [
  {
    id: 'mild-cold',
    label: 'Mild Seasonal Cold',
    data: {
      temperatureC: 37.3,
      spo2Pct: 98,
      heartRateBpm: 76,
      ageYears: 28,
      anosmia: false,
      dryCough: false,
      shortnessOfBreath: false,
      fatigue: false,
      soreThroat: true,
      closeContact: false,
    },
  },
  {
    id: 'moderate-suspect',
    label: 'Moderate Viral Suspect',
    data: {
      temperatureC: 38.4,
      spo2Pct: 95,
      heartRateBpm: 94,
      ageYears: 44,
      anosmia: true,
      dryCough: true,
      shortnessOfBreath: false,
      fatigue: true,
      soreThroat: false,
      closeContact: true,
    },
  },
  {
    id: 'severe-hypoxia',
    label: 'Maximum Symptoms Alert',
    data: {
      temperatureC: 39.4,
      spo2Pct: 89,
      heartRateBpm: 118,
      ageYears: 67,
      anosmia: true,
      dryCough: true,
      shortnessOfBreath: true,
      fatigue: true,
      soreThroat: false,
      closeContact: true,
    },
  },
];

interface TriageLogItem {
  id: string;
  timestamp: string;
  ageYears: number;
  spo2Pct: number;
  temperatureC: number;
  probabilityPct: number;
  tier: 'low' | 'moderate' | 'high';
  tierShort: string;
  glyph: '●' | '▲' | '✖';
}

const INITIAL_QUEUE: TriageLogItem[] = [
  {
    id: 'PT-4091',
    timestamp: '09:14:22',
    ageYears: 64,
    spo2Pct: 90,
    temperatureC: 39.1,
    probabilityPct: 96.4,
    tier: 'high',
    tierShort: 'High Risk',
    glyph: '✖',
  },
  {
    id: 'PT-4092',
    timestamp: '09:19:05',
    ageYears: 39,
    spo2Pct: 95,
    temperatureC: 38.2,
    probabilityPct: 61.8,
    tier: 'moderate',
    tierShort: 'Moderate Risk',
    glyph: '▲',
  },
  {
    id: 'PT-4093',
    timestamp: '09:24:48',
    ageYears: 24,
    spo2Pct: 99,
    temperatureC: 37.1,
    probabilityPct: 9.4,
    tier: 'low',
    tierShort: 'Low Risk',
    glyph: '●',
  },
];

const PRECAUTION_STEPS = [
  {
    id: 'isolate',
    title: 'Immediate Room & Washroom Isolation',
    detail:
      'Move immediately to a separate, cross-ventilated room away from elderly, pregnant, or immunocompromised household members.',
  },
  {
    id: 'oximeter',
    title: 'Track SpO₂ & Temperature Every 4 Hours',
    detail:
      'Check blood oxygen with a pulse oximeter. If SpO₂ drops to 92% or lower or chest tightness develops, call an ambulance (108 / 112) immediately.',
  },
  {
    id: 'mask',
    title: 'Double / N95 Masking & Zero Shared Items',
    detail:
      'Wear a snug N95 mask whenever caregivers approach; keep dishes, towels, phones, and bedding strictly separate.',
  },
  {
    id: 'medical',
    title: 'Tele-Consult Physician & Confirm via RT-PCR',
    detail:
      'Avoid self-medicating antibiotics or steroids. Schedule an RT-PCR swab and follow clinician-prescribed hydration and antipyretics.',
  },
  {
    id: 'contacts',
    title: 'Notify Close Contacts (Past 48–72 Hours)',
    detail:
      'Alert anyone you met indoors without a mask and disinfect high-touch surfaces (door handles, switches, faucets) daily.',
  },
  {
    id: 'safety-prep',
    title: 'Keep Hospital, Oxygen & Quarantine Locations Ready',
    detail:
      'Bookmark the nearest emergency hospital, ambulance dispatch, oxygen cylinder centre, and quarantine ward using the Safety Map below.',
  },
];

export const SymptomTriageEngine: React.FC = () => {
  const [input, setInput] = useState<SymptomInput>(PATIENT_PRESETS[1].data);
  const [activePreset, setActivePreset] = useState<string>('moderate-suspect');
  const [queue, setQueue] = useState<TriageLogItem[]>(INITIAL_QUEUE);
  const [checkedPrecautions, setCheckedPrecautions] = useState<Record<string, boolean>>({});

  const result = useMemo(() => evaluateSymptomRisk(input), [input]);

  const activeSymptomCount = [
    input.anosmia,
    input.dryCough,
    input.shortnessOfBreath,
    input.fatigue,
    input.soreThroat,
    input.closeContact,
  ].filter(Boolean).length;

  const isMaximumSymptoms = result.tier === 'high' || activeSymptomCount >= 4;

  const applyPreset = (preset: PatientPreset) => {
    setActivePreset(preset.id);
    setInput(preset.data);
  };

  const toggleSymptom = (key: keyof SymptomInput) => {
    setActivePreset('custom');
    setInput((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const updateVital = (key: keyof SymptomInput, value: number) => {
    setActivePreset('custom');
    setInput((prev) => ({ ...prev, [key]: value }));
  };

  const togglePrecaution = (id: string) => {
    setCheckedPrecautions((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleLogCase = () => {
    const now = new Date();
    const timeStr = now.toTimeString().slice(0, 8);
    const nextId = `PT-${4094 + queue.length - INITIAL_QUEUE.length}`;
    const tierShort =
      result.tier === 'high' ? 'High Risk' : result.tier === 'moderate' ? 'Moderate Risk' : 'Low Risk';
    setQueue((prev) => [
      {
        id: nextId,
        timestamp: timeStr,
        ageYears: input.ageYears,
        spo2Pct: input.spo2Pct,
        temperatureC: input.temperatureC,
        probabilityPct: result.probabilityPct,
        tier: result.tier,
        tierShort,
        glyph: result.glyph,
      },
      ...prev,
    ]);
  };

  const handleDownloadCsv = () => {
    const header = 'Case_ID,Time,Age,SpO2_Pct,Temp_C,Risk_Probability_Pct,Triage_Tier\n';
    const rows = queue
      .map(
        (q) =>
          `${q.id},${q.timestamp},${q.ageYears},${q.spo2Pct},${q.temperatureC.toFixed(1)},${q.probabilityPct},${q.tierShort}`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'pandemic-ai-triage-log.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const tierTone =
    result.tier === 'high'
      ? 'text-rose-800 bg-rose-50 border-rose-300'
      : result.tier === 'moderate'
        ? 'text-amber-800 bg-amber-50 border-amber-300'
        : 'text-teal-800 bg-teal-50 border-teal-300';

  return (
    <section id="symptom-triage" className="scroll-mt-24 py-12 border-t border-rose-200/70">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-mono text-rose-700 tracking-wide mb-1.5">
            02 · Automated Symptom Screening via Data Analysis
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            Explainable Clinical Triage & Risk Scoring Classifier
          </h2>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl mt-2">
            Evaluates vital telemetry and symptom clusters through a calibrated logistic risk model to prioritize silent hypoxia and display mandatory safety precautions when high symptoms appear.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-white rounded-lg border border-rose-200 shrink-0 self-start">
          {PATIENT_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activePreset === preset.id
                  ? 'bg-rose-700 text-white'
                  : 'text-slate-700 hover:bg-rose-50'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Inputs */}
        <div className="lg:col-span-5 bg-white border border-rose-200/80 rounded-xl p-6 space-y-6">
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-slate-900">Patient Vital Measurements</h3>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <label htmlFor="vital-spo2" className="font-medium text-slate-700">
                  Blood Oxygen Saturation (SpO₂)
                </label>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {input.spo2Pct}%
                </span>
              </div>
              <input
                id="vital-spo2"
                type="range"
                min={85}
                max={100}
                step={1}
                value={input.spo2Pct}
                onChange={(e) => updateVital('spo2Pct', parseInt(e.target.value, 10))}
                className="w-full cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <label htmlFor="vital-temp" className="font-medium text-slate-700">
                  Body Temperature
                </label>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {input.temperatureC.toFixed(1)} °C
                </span>
              </div>
              <input
                id="vital-temp"
                type="range"
                min={36.2}
                max={40.4}
                step={0.1}
                value={input.temperatureC}
                onChange={(e) => updateVital('temperatureC', parseFloat(e.target.value))}
                className="w-full cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label htmlFor="vital-hr" className="font-medium text-slate-700">
                    Heart Rate
                  </label>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {input.heartRateBpm} bpm
                  </span>
                </div>
                <input
                  id="vital-hr"
                  type="range"
                  min={55}
                  max={135}
                  step={1}
                  value={input.heartRateBpm}
                  onChange={(e) => updateVital('heartRateBpm', parseInt(e.target.value, 10))}
                  className="w-full cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label htmlFor="vital-age" className="font-medium text-slate-700">
                    Patient Age
                  </label>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {input.ageYears} yrs
                  </span>
                </div>
                <input
                  id="vital-age"
                  type="range"
                  min={8}
                  max={88}
                  step={1}
                  value={input.ageYears}
                  onChange={(e) => updateVital('ageYears', parseInt(e.target.value, 10))}
                  className="w-full cursor-pointer"
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">
              Reported Symptoms & Exposure History
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(
                [
                  ['anosmia', 'Loss of Taste / Smell'],
                  ['shortnessOfBreath', 'Shortness of Breath'],
                  ['dryCough', 'Persistent Dry Cough'],
                  ['closeContact', 'Known Close Contact'],
                  ['fatigue', 'Fatigue / Body Ache'],
                  ['soreThroat', 'Sore Throat'],
                ] as const
              ).map(([key, label]) => {
                const checked = input[key];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggleSymptom(key)}
                    aria-pressed={checked}
                    className={`flex items-center justify-between px-3 py-2 text-xs font-medium rounded-lg border transition-colors text-left ${
                      checked
                        ? 'bg-rose-50 border-rose-600 text-rose-900'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className="truncate">{label}</span>
                    <span className="font-mono text-[11px] ml-2 shrink-0">
                      {checked ? 'YES' : 'NO'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogCase}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-rose-700 hover:bg-rose-800 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Screen & Add to Triage Queue</span>
          </button>
        </div>

        {/* Right Model Output + Queue */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          <div className="bg-white border border-rose-200/80 rounded-xl p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
              <div>
                <div className="text-xs text-slate-500">Predicted Viral Risk Probability</div>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-4xl font-semibold font-mono tabular-nums text-slate-900">
                    {result.probabilityPct.toFixed(1)}%
                  </span>
                  <span className="text-xs font-mono text-slate-500">
                    Escalation: {result.escalationWindow}
                  </span>
                </div>
              </div>

              <div className={`px-3.5 py-2 rounded-lg border text-xs font-semibold ${tierTone}`}>
                <span className="mr-1.5">{result.glyph}</span>
                {result.tierLabel}
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-900 mb-1">
                Automated Clinical Recommendation
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">{result.recommendation}</p>
            </div>

            <div className="pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between text-xs mb-3">
                <span className="font-semibold text-slate-900">
                  Model Feature Attributions (Log-Odds Contribution)
                </span>
                <span className="font-mono text-slate-400">Explainable Weights</span>
              </div>
              <div className="space-y-2.5">
                {result.contributions.map((c) => {
                  const pct = Math.min(100, Math.round((c.weight / 3.4) * 100));
                  return (
                    <div key={c.feature} className="grid grid-cols-12 items-center gap-3 text-xs">
                      <div className="col-span-5 text-slate-700 truncate">{c.feature}</div>
                      <div className="col-span-2 font-mono tabular-nums text-slate-500 text-right">
                        {c.valueLabel}
                      </div>
                      <div className="col-span-4 h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-150 ${
                            c.weight >= 1.5
                              ? 'bg-rose-600'
                              : c.weight >= 0.7
                                ? 'bg-amber-500'
                                : 'bg-teal-600'
                          }`}
                          style={{ width: `${Math.max(4, pct)}%` }}
                        />
                      </div>
                      <div className="col-span-1 font-mono tabular-nums text-slate-700 text-right">
                        +{c.weight.toFixed(1)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Live Triage Queue */}
          <div className="bg-white border border-rose-200/80 rounded-xl p-6">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Prioritized Screening Queue
                </h3>
                <p className="text-xs text-slate-500">
                  {queue.length} screened patients · sorted by recent intake
                </p>
              </div>
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3 font-medium">Case ID</th>
                    <th className="py-2 px-3 font-medium">Time</th>
                    <th className="py-2 px-3 font-medium">Age</th>
                    <th className="py-2 px-3 font-medium">SpO₂</th>
                    <th className="py-2 px-3 font-medium">Temp</th>
                    <th className="py-2 px-3 font-medium">Risk</th>
                    <th className="py-2 pl-3 font-medium">Triage Tier</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                  {queue.slice(0, 5).map((item) => {
                    const colorCls =
                      item.tier === 'high'
                        ? 'text-rose-700'
                        : item.tier === 'moderate'
                          ? 'text-amber-700'
                          : 'text-teal-700';
                    return (
                      <tr key={item.id} className="text-slate-700">
                        <td className="py-2.5 pr-3 font-semibold text-slate-900">{item.id}</td>
                        <td className="py-2.5 px-3 text-slate-500">{item.timestamp}</td>
                        <td className="py-2.5 px-3">{item.ageYears}y</td>
                        <td className="py-2.5 px-3">{item.spo2Pct}%</td>
                        <td className="py-2.5 px-3">{item.temperatureC.toFixed(1)}°C</td>
                        <td className="py-2.5 px-3 font-semibold">{item.probabilityPct.toFixed(1)}%</td>
                        <td className={`py-2.5 pl-3 font-sans font-semibold ${colorCls}`}>
                          {item.glyph} {item.tierShort}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Precaution List After Finding Maximum Pandemic Symptoms */}
      <div
        className={`mt-6 rounded-xl border p-6 transition-colors ${
          isMaximumSymptoms
            ? 'bg-rose-50/90 border-rose-400'
            : 'bg-white border-rose-200/80'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-rose-200/70">
          <div>
            <div className="text-xs font-mono font-semibold text-rose-700">
              {isMaximumSymptoms
                ? '✖ Maximum Symptoms Detected — Immediate Action Checklist'
                : '● Standard Safety Protocol — Precaution Checklist'}
            </div>
            <h3 className="text-lg font-semibold text-slate-900 mt-1">
              Precautions to Take After Finding Maximum Pandemic Symptoms
            </h3>
          </div>
          <a
            href="#nearby-safety"
            className="px-4 py-2 text-xs font-semibold text-white bg-rose-700 hover:bg-rose-800 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            Track Nearby Care & Oxygen
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-5">
          {PRECAUTION_STEPS.map((step, idx) => {
            const done = !!checkedPrecautions[step.id];
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => togglePrecaution(step.id)}
                className={`text-left p-4 rounded-lg border transition-colors flex items-start gap-3 ${
                  done
                    ? 'bg-teal-50/70 border-teal-300'
                    : 'bg-white border-rose-200/80 hover:border-rose-400'
                }`}
              >
                <span className="mt-0.5 shrink-0 text-rose-700">
                  {done ? (
                    <CheckSquare className="w-4 h-4 text-teal-700" />
                  ) : (
                    <Square className="w-4 h-4 text-rose-700" />
                  )}
                </span>
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    {idx + 1}. {step.title}
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{step.detail}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
