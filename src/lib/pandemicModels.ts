export interface SeirParams {
  r0: number;
  aiLeadDays: number;
  compliancePct: number;
  vaccinationPct: number;
}

export interface SeirDayPoint {
  day: number;
  baselineS: number;
  baselineE: number;
  baselineI: number;
  baselineR: number;
  aiS: number;
  aiE: number;
  aiI: number;
  aiR: number;
  baselineIcu: number;
  aiIcu: number;
}

export interface SeirSummary {
  points: SeirDayPoint[];
  icuCapacity: number;
  peakBaselineI: number;
  peakAiI: number;
  peakReductionPct: number;
  icuOverflowDaysBaseline: number;
  icuOverflowDaysAi: number;
  totalCasesBaseline: number;
  totalCasesAi: number;
  casesAvoided: number;
  aiTriggerDay: number;
  baselineTriggerDay: number;
}

export function simulateSeirComparison(params: SeirParams): SeirSummary {
  const N = 100000;
  const days = 120;
  const sigma = 1 / 4.5; // incubation rate
  const gamma = 1 / 7.0; // recovery rate
  const icuRate = 0.042; // 4.2% of active infectious require critical care
  const icuCapacity = 650; // beds per 100k population

  const initialVaccinated = Math.round(N * (params.vaccinationPct / 100) * 0.85);
  const initialInfected = 120;
  const initialExposed = 240;

  let bS = Math.max(0, N - initialInfected - initialExposed - Math.round(initialVaccinated * 0.35));
  let bE = initialExposed;
  let bI = initialInfected;
  let bR = N - bS - bE - bI;

  let aS = Math.max(0, N - initialInfected - initialExposed - initialVaccinated);
  let aE = initialExposed;
  let aI = initialInfected;
  let aR = N - aS - aE - aI;

  const baselineTriggerDay = 34; // reactive lockdown after hospital strain appears
  const aiTriggerDay = Math.max(4, baselineTriggerDay - params.aiLeadDays);
  const aiInterventionFactor = 1 - (params.compliancePct / 100) * 0.72;
  const baselineReactiveFactor = 1 - Math.min(0.42, (params.compliancePct / 100) * 0.45);

  const points: SeirDayPoint[] = [];
  let peakBaselineI = 0;
  let peakAiI = 0;
  let icuOverflowDaysBaseline = 0;
  let icuOverflowDaysAi = 0;

  const dt = 0.25; // 4 sub-steps per day for smooth integration

  for (let day = 0; day <= days; day++) {
    const baselineIcu = Math.round(bI * icuRate);
    const aiIcu = Math.round(aI * icuRate);

    if (bI > peakBaselineI) peakBaselineI = Math.round(bI);
    if (aI > peakAiI) peakAiI = Math.round(aI);
    if (baselineIcu > icuCapacity) icuOverflowDaysBaseline++;
    if (aiIcu > icuCapacity) icuOverflowDaysAi++;

    points.push({
      day,
      baselineS: Math.round(bS),
      baselineE: Math.round(bE),
      baselineI: Math.round(bI),
      baselineR: Math.round(bR),
      aiS: Math.round(aS),
      aiE: Math.round(aE),
      aiI: Math.round(aI),
      aiR: Math.round(aR),
      baselineIcu,
      aiIcu,
    });

    if (day === days) break;

    const betaBase = params.r0 * gamma;
    const betaBaseline = day >= baselineTriggerDay ? betaBase * baselineReactiveFactor : betaBase;
    const betaAi = day >= aiTriggerDay ? betaBase * aiInterventionFactor : betaBase;

    for (let step = 0; step < 4; step++) {
      // Baseline SEIR step
      const dBS = (-betaBaseline * bS * bI) / N;
      const dBE = (betaBaseline * bS * bI) / N - sigma * bE;
      const dBI = sigma * bE - gamma * bI;
      const dBR = gamma * bI;
      bS = Math.max(0, bS + dBS * dt);
      bE = Math.max(0, bE + dBE * dt);
      bI = Math.max(0, bI + dBI * dt);
      bR = Math.min(N, bR + dBR * dt);

      // AI-Guided SEIR step
      const dAS = (-betaAi * aS * aI) / N;
      const dAE = (betaAi * aS * aI) / N - sigma * aE;
      const dAI = sigma * aE - gamma * aI;
      const dAR = gamma * aI;
      aS = Math.max(0, aS + dAS * dt);
      aE = Math.max(0, aE + dAE * dt);
      aI = Math.max(0, aI + dAI * dt);
      aR = Math.min(N, aR + dAR * dt);
    }
  }

  const totalCasesBaseline = Math.round(
    N - points[days].baselineS - Math.round(initialVaccinated * 0.35)
  );
  const totalCasesAi = Math.round(N - points[days].aiS - initialVaccinated);
  const safeBaselineTotal = Math.max(peakBaselineI, totalCasesBaseline);
  const safeAiTotal = Math.max(peakAiI, totalCasesAi);

  const peakReductionPct =
    peakBaselineI > 0
      ? Math.max(0, Math.round(((peakBaselineI - peakAiI) / peakBaselineI) * 1000) / 10)
      : 0;

  return {
    points,
    icuCapacity,
    peakBaselineI,
    peakAiI,
    peakReductionPct,
    icuOverflowDaysBaseline,
    icuOverflowDaysAi,
    totalCasesBaseline: safeBaselineTotal,
    totalCasesAi: safeAiTotal,
    casesAvoided: Math.max(0, safeBaselineTotal - safeAiTotal),
    aiTriggerDay,
    baselineTriggerDay,
  };
}

export interface SymptomInput {
  temperatureC: number;
  spo2Pct: number;
  heartRateBpm: number;
  ageYears: number;
  anosmia: boolean;
  dryCough: boolean;
  shortnessOfBreath: boolean;
  fatigue: boolean;
  soreThroat: boolean;
  closeContact: boolean;
}

export interface FeatureContribution {
  feature: string;
  valueLabel: string;
  weight: number;
}

export interface SymptomRiskResult {
  probabilityPct: number;
  tier: 'low' | 'moderate' | 'high';
  tierLabel: string;
  glyph: '●' | '▲' | '✖';
  recommendation: string;
  escalationWindow: string;
  contributions: FeatureContribution[];
}

export function evaluateSymptomRisk(input: SymptomInput): SymptomRiskResult {
  const intercept = -3.35;

  const feverDelta = Math.max(0, input.temperatureC - 37.2);
  const feverWeight = Math.min(2.4, feverDelta * 1.15);

  const spo2Deficit = Math.max(0, 96 - input.spo2Pct);
  const spo2Weight = Math.min(3.4, spo2Deficit * 0.48);

  const hrWeight = input.heartRateBpm > 98 ? Math.min(0.85, (input.heartRateBpm - 98) * 0.025) : 0;
  const ageWeight = input.ageYears >= 60 ? Math.min(1.0, (input.ageYears - 55) * 0.03) : 0;

  const anosmiaWeight = input.anosmia ? 2.15 : 0;
  const coughWeight = input.dryCough ? 1.05 : 0;
  const breathWeight = input.shortnessOfBreath ? 1.75 : 0;
  const fatigueWeight = input.fatigue ? 0.65 : 0;
  const throatWeight = input.soreThroat ? 0.35 : 0;
  const contactWeight = input.closeContact ? 1.35 : 0;

  const z =
    intercept +
    feverWeight +
    spo2Weight +
    hrWeight +
    ageWeight +
    anosmiaWeight +
    coughWeight +
    breathWeight +
    fatigueWeight +
    throatWeight +
    contactWeight;

  const rawProb = 1 / (1 + Math.exp(-z));
  const probabilityPct = Math.min(99.4, Math.max(1.2, Math.round(rawProb * 1000) / 10));

  let tier: 'low' | 'moderate' | 'high' = 'low';
  let tierLabel = 'Low Risk — Home Monitoring';
  let glyph: '●' | '▲' | '✖' = '●';
  let recommendation =
    'Continue standard hygiene, repeat automated vital check in 24 hours, and schedule routine rapid antigen screening if close contact occurred.';
  let escalationWindow = 'Re-screen in 24h';

  if (probabilityPct >= 70 || input.spo2Pct <= 92) {
    tier = 'high';
    tierLabel = 'High Risk — Immediate Isolation & Clinical Care';
    glyph = '✖';
    recommendation =
      'Trigger immediate isolation protocol, assign priority RT-PCR + chest imaging slot, and alert emergency oxygen-capable ICU ward.';
    escalationWindow = 'Immediate (< 15 min)';
  } else if (probabilityPct >= 35) {
    tier = 'moderate';
    tierLabel = 'Moderate Risk — Telehealth & PCR Screening';
    glyph = '▲';
    recommendation =
      'Self-isolate from household contacts, book automated drive-through RT-PCR confirmation, and monitor SpO2 twice daily.';
    escalationWindow = 'Within 4 hours';
  }

  const allContributions: FeatureContribution[] = [
    {
      feature: 'Blood Oxygen (SpO2)',
      valueLabel: `${input.spo2Pct}%`,
      weight: Number(spo2Weight.toFixed(2)),
    },
    {
      feature: 'Body Temperature',
      valueLabel: `${input.temperatureC.toFixed(1)} °C`,
      weight: Number(feverWeight.toFixed(2)),
    },
    {
      feature: 'Anosmia (Taste/Smell Loss)',
      valueLabel: input.anosmia ? 'Present' : 'Absent',
      weight: Number(anosmiaWeight.toFixed(2)),
    },
    {
      feature: 'Dyspnea (Shortness of Breath)',
      valueLabel: input.shortnessOfBreath ? 'Present' : 'Absent',
      weight: Number(breathWeight.toFixed(2)),
    },
    {
      feature: 'Close Contact Exposure',
      valueLabel: input.closeContact ? 'Confirmed' : 'None',
      weight: Number(contactWeight.toFixed(2)),
    },
    {
      feature: 'Dry Persistent Cough',
      valueLabel: input.dryCough ? 'Present' : 'Absent',
      weight: Number(coughWeight.toFixed(2)),
    },
    {
      feature: 'Age Risk Factor',
      valueLabel: `${input.ageYears} yrs`,
      weight: Number(ageWeight.toFixed(2)),
    },
    {
      feature: 'Resting Heart Rate',
      valueLabel: `${input.heartRateBpm} bpm`,
      weight: Number(hrWeight.toFixed(2)),
    },
    {
      feature: 'Fatigue / Myalgia',
      valueLabel: input.fatigue ? 'Present' : 'Absent',
      weight: Number(fatigueWeight.toFixed(2)),
    },
  ].sort((a, b) => b.weight - a.weight);

  return {
    probabilityPct,
    tier,
    tierLabel,
    glyph,
    recommendation,
    escalationWindow,
    contributions: allContributions.slice(0, 6),
  };
}

export interface WardResourceState {
  id: string;
  name: string;
  district: string;
  icuSupply: number;
  icuDemand: number;
  ventilatorSupply: number;
  ventilatorDemand: number;
  oxygenSupplyLpm: number;
  oxygenDemandLpm: number;
}

export interface TransferManifest {
  id: string;
  resource: 'ICU Beds' | 'Ventilators' | 'Oxygen (L/min)';
  fromWard: string;
  toWard: string;
  amount: number;
}

export interface WardOptimizedView extends WardResourceState {
  optimizedIcuSupply: number;
  optimizedVentSupply: number;
  optimizedOxygenSupply: number;
  preStatus: 'Nominal' | 'Elevated' | 'Critical';
  postStatus: 'Nominal' | 'Elevated' | 'Critical';
}

export interface ResourceOptimizationResult {
  wards: WardOptimizedView[];
  transfers: TransferManifest[];
  criticalPreCount: number;
  criticalPostCount: number;
  unmetDemandPre: number;
  unmetDemandPost: number;
}

function getWardStatus(
  icuSupply: number,
  icuDemand: number,
  ventSupply: number,
  ventDemand: number,
  o2Supply: number,
  o2Demand: number
): 'Nominal' | 'Elevated' | 'Critical' {
  const maxRatio = Math.max(
    icuDemand / Math.max(1, icuSupply),
    ventDemand / Math.max(1, ventSupply),
    o2Demand / Math.max(1, o2Supply)
  );
  if (maxRatio > 1.0) return 'Critical';
  if (maxRatio >= 0.85) return 'Elevated';
  return 'Nominal';
}

export function optimizeHospitalResources(
  baseWards: WardResourceState[],
  surgeMultiplier: number,
  spikeWardId: string | null,
  reserveBufferPct: number
): ResourceOptimizationResult {
  const scaledWards = baseWards.map((w) => {
    const spikeFactor = spikeWardId === w.id ? 1.38 : 1.0;
    return {
      ...w,
      icuDemand: Math.round(w.icuDemand * surgeMultiplier * spikeFactor),
      ventilatorDemand: Math.round(w.ventilatorDemand * surgeMultiplier * spikeFactor),
      oxygenDemandLpm: Math.round(w.oxygenDemandLpm * surgeMultiplier * spikeFactor),
    };
  });

  const optimized = scaledWards.map((w) => ({
    ...w,
    optimizedIcuSupply: w.icuSupply,
    optimizedVentSupply: w.ventilatorSupply,
    optimizedOxygenSupply: w.oxygenSupplyLpm,
  }));

  const transfers: TransferManifest[] = [];
  const buffer = 1 + reserveBufferPct / 100;

  function rebalanceResource(
    resourceName: TransferManifest['resource'],
    getSupply: (w: (typeof optimized)[number]) => number,
    setSupply: (w: (typeof optimized)[number], val: number) => void,
    getDemand: (w: (typeof optimized)[number]) => number,
    minTransferUnit: number
  ) {
    const deficits = optimized
      .map((w, idx) => ({ idx, need: Math.max(0, getDemand(w) - getSupply(w)) }))
      .filter((d) => d.need > 0)
      .sort((a, b) => b.need - a.need);

    const surpluses = optimized
      .map((w, idx) => ({
        idx,
        available: Math.max(0, Math.floor(getSupply(w) - getDemand(w) * buffer)),
      }))
      .filter((s) => s.available >= minTransferUnit)
      .sort((a, b) => b.available - a.available);

    for (const def of deficits) {
      let remaining = def.need;
      for (const sur of surpluses) {
        if (remaining <= 0) break;
        if (sur.available < minTransferUnit) continue;
        const move = Math.min(remaining, sur.available);
        if (move >= minTransferUnit) {
          setSupply(optimized[sur.idx], getSupply(optimized[sur.idx]) - move);
          setSupply(optimized[def.idx], getSupply(optimized[def.idx]) + move);
          sur.available -= move;
          remaining -= move;
          transfers.push({
            id: `${resourceName}-${sur.idx}-${def.idx}-${transfers.length}`,
            resource: resourceName,
            fromWard: optimized[sur.idx].name,
            toWard: optimized[def.idx].name,
            amount: move,
          });
        }
      }
    }
  }

  rebalanceResource(
    'ICU Beds',
    (w) => w.optimizedIcuSupply,
    (w, v) => {
      w.optimizedIcuSupply = v;
    },
    (w) => w.icuDemand,
    1
  );

  rebalanceResource(
    'Ventilators',
    (w) => w.optimizedVentSupply,
    (w, v) => {
      w.optimizedVentSupply = v;
    },
    (w) => w.ventilatorDemand,
    1
  );

  rebalanceResource(
    'Oxygen (L/min)',
    (w) => w.optimizedOxygenSupply,
    (w, v) => {
      w.optimizedOxygenSupply = v;
    },
    (w) => w.oxygenDemandLpm,
    25
  );

  let criticalPreCount = 0;
  let criticalPostCount = 0;
  let unmetDemandPre = 0;
  let unmetDemandPost = 0;

  const wards: WardOptimizedView[] = optimized.map((w) => {
    const preStatus = getWardStatus(
      w.icuSupply,
      w.icuDemand,
      w.ventilatorSupply,
      w.ventilatorDemand,
      w.oxygenSupplyLpm,
      w.oxygenDemandLpm
    );
    const postStatus = getWardStatus(
      w.optimizedIcuSupply,
      w.icuDemand,
      w.optimizedVentSupply,
      w.ventilatorDemand,
      w.optimizedOxygenSupply,
      w.oxygenDemandLpm
    );
    if (preStatus === 'Critical') criticalPreCount++;
    if (postStatus === 'Critical') criticalPostCount++;

    unmetDemandPre +=
      Math.max(0, w.icuDemand - w.icuSupply) +
      Math.max(0, w.ventilatorDemand - w.ventilatorSupply);
    unmetDemandPost +=
      Math.max(0, w.icuDemand - w.optimizedIcuSupply) +
      Math.max(0, w.ventilatorDemand - w.optimizedVentSupply);

    return {
      ...w,
      preStatus,
      postStatus,
    };
  });

  return {
    wards,
    transfers,
    criticalPreCount,
    criticalPostCount,
    unmetDemandPre,
    unmetDemandPost,
  };
}

export type TimeSlot = 'morning' | 'midday' | 'evening';

export interface SmartZoneState {
  id: string;
  name: string;
  zoneType: string;
  x: number;
  y: number;
  densityPerSqm: number;
  compliancePct: number;
  airChangesPerHour: number;
  status: 'Nominal' | 'Elevated' | 'Critical';
  aiAction: string;
}

export function computeCityZones(timeSlot: TimeSlot, aiReroutingActive: boolean): SmartZoneState[] {
  const baseByTime: Record<TimeSlot, Record<string, number>> = {
    morning: {
      rail: 2.65,
      market: 1.45,
      campus: 2.15,
      metro: 2.4,
      hospital: 1.25,
      tech: 1.85,
    },
    midday: {
      rail: 1.35,
      market: 2.35,
      campus: 1.9,
      metro: 1.5,
      hospital: 1.4,
      tech: 1.3,
    },
    evening: {
      rail: 2.8,
      market: 2.5,
      campus: 1.2,
      metro: 2.7,
      hospital: 1.35,
      tech: 1.95,
    },
  };

  const raw = baseByTime[timeSlot];

  const meta = [
    {
      id: 'rail',
      name: 'Central Railway Concourse',
      zoneType: 'Intercity Transit Hub',
      x: 110,
      y: 95,
      actionOn: 'Staggered platform gates & parallel concourse diversion active',
      actionOff: 'Standard platform boarding without automated density throttling',
    },
    {
      id: 'market',
      name: 'Municipal Market Square',
      zoneType: 'Essential Supply Plaza',
      x: 310,
      y: 75,
      actionOn: 'Slot-based entry alerts & pedestrian one-way lane routing',
      actionOff: 'Unregulated pedestrian flow across north-south stalls',
    },
    {
      id: 'campus',
      name: 'University Campus Hub',
      zoneType: 'Academic Corridor',
      x: 505,
      y: 105,
      actionOn: 'Hybrid timetable load-balancing across lecture halls',
      actionOff: 'Synchronized class changeovers creating corridor spikes',
    },
    {
      id: 'metro',
      name: 'Metro Interchange B',
      zoneType: 'Rapid Transit Node',
      x: 165,
      y: 235,
      actionOn: 'Dynamic express shuttle dispatch & digital queue spacing',
      actionOff: 'Fixed 8-minute headway causing concourse congestion',
    },
    {
      id: 'hospital',
      name: 'City Hospital Perimeter',
      zoneType: 'Medical Buffer Zone',
      x: 360,
      y: 225,
      actionOn: 'Dedicated ambulance green-wave & outpatient triage separation',
      actionOff: 'Mixed civilian traffic near emergency intake bay',
    },
    {
      id: 'tech',
      name: 'Tech Park Plaza',
      zoneType: 'Commercial District',
      x: 530,
      y: 240,
      actionOn: 'Automated HVAC HEPA purge & staggered shift exit windows',
      actionOff: 'Standard ventilation schedule during peak lobby exit',
    },
  ];

  return meta.map((m) => {
    const baseDensity = raw[m.id];
    const densityPerSqm = aiReroutingActive
      ? Number(Math.max(0.65, baseDensity * 0.56).toFixed(2))
      : baseDensity;

    const compliancePct = aiReroutingActive
      ? Math.min(97, Math.round(98 - densityPerSqm * 7))
      : Math.max(41, Math.round(92 - densityPerSqm * 18));

    const airChangesPerHour = aiReroutingActive
      ? densityPerSqm > 1.3
        ? 12
        : 9
      : 5;

    let status: 'Nominal' | 'Elevated' | 'Critical' = 'Nominal';
    if (densityPerSqm >= 2.0) status = 'Critical';
    else if (densityPerSqm >= 1.35) status = 'Elevated';

    return {
      id: m.id,
      name: m.name,
      zoneType: m.zoneType,
      x: m.x,
      y: m.y,
      densityPerSqm,
      compliancePct,
      airChangesPerHour,
      status,
      aiAction: aiReroutingActive ? m.actionOn : m.actionOff,
    };
  });
}
