import { WardResourceState } from '../lib/pandemicModels';

export interface TeamMember {
  rollNo: string;
  name: string;
  focusArea: string;
}

export const GROUP_FIVE_PROJECT = {
  groupNumber: 5,
  title: 'AI Applications In Pandemic Management',
  abstract:
    'This project explores the integration of Artificial Intelligence and Machine Learning algorithms to enhance healthcare responses during a pandemic. The system focuses on predictive modeling for outbreak tracking, automated symptom screening via data analysis, and smart resource allocation (such as tracking hospital infrastructure and medical supplies) to assist public health decision-making.',
  sdgs: [
    {
      code: 'SDG 3',
      name: 'Good Health and Well-being',
      summary:
        'Strengthening early epidemic warning, automated clinical risk triage, and rapid public health management during global viral crises.',
    },
    {
      code: 'SDG 11',
      name: 'Sustainable Cities and Communities',
      summary:
        'Deploying AI systems for anonymous crowd monitoring and hospital resource optimization to build disaster-resilient smart cities and public spaces.',
    },
  ],
  members: [
    {
      rollNo: '202601080184',
      name: 'Prasad Kothawade',
      focusArea: 'Predictive Outbreak Modeling (SEIR & Time-Series)',
    },
    {
      rollNo: '202601080181',
      name: 'Yuvraj Kalam',
      focusArea: 'Automated Symptom Screening & Risk Classification',
    },
    {
      rollNo: '202601080172',
      name: 'Krishna Chaudhari',
      focusArea: 'Smart Hospital Resource & Supply Allocation',
    },
    {
      rollNo: '202601080187',
      name: 'Abhinav Thombre',
      focusArea: 'SDG 11 Crowd Monitoring & Smart-City Resilience',
    },
  ] as TeamMember[],
};

export const INITIAL_WARDS: WardResourceState[] = [
  {
    id: 'central',
    name: 'Central Metro Hospital',
    district: 'Zone A · High Density',
    icuSupply: 48,
    icuDemand: 62,
    ventilatorSupply: 30,
    ventilatorDemand: 39,
    oxygenSupplyLpm: 950,
    oxygenDemandLpm: 1180,
  },
  {
    id: 'north',
    name: 'North Trauma Center',
    district: 'Zone B · Transit Hub',
    icuSupply: 40,
    icuDemand: 46,
    ventilatorSupply: 26,
    ventilatorDemand: 29,
    oxygenSupplyLpm: 820,
    oxygenDemandLpm: 900,
  },
  {
    id: 'east',
    name: 'East Industrial Ward',
    district: 'Zone C · Logistics Belt',
    icuSupply: 44,
    icuDemand: 22,
    ventilatorSupply: 32,
    ventilatorDemand: 14,
    oxygenSupplyLpm: 1100,
    oxygenDemandLpm: 540,
  },
  {
    id: 'south',
    name: 'South Suburban Clinic',
    district: 'Zone D · Residential',
    icuSupply: 38,
    icuDemand: 19,
    ventilatorSupply: 28,
    ventilatorDemand: 12,
    oxygenSupplyLpm: 980,
    oxygenDemandLpm: 460,
  },
  {
    id: 'west',
    name: 'West University Medical',
    district: 'Zone E · Research Campus',
    icuSupply: 52,
    icuDemand: 34,
    ventilatorSupply: 36,
    ventilatorDemand: 21,
    oxygenSupplyLpm: 1240,
    oxygenDemandLpm: 720,
  },
];

export interface PandemicComparisonRow {
  domain: string;
  reactive2020: string;
  aiPreparedFuture: string;
  measurableGain: string;
}

export const PANDEMIC_COMPARISON: PandemicComparisonRow[] = [
  {
    domain: 'Outbreak Detection',
    reactive2020: 'Lagging confirmed case counts and manual lab reporting (14–21 day delay).',
    aiPreparedFuture: 'Wastewater viral load + mobility anomaly ML models flag surges 10–18 days early.',
    measurableGain: 'Up to 62% lower peak infection wave',
  },
  {
    domain: 'Symptom Triage',
    reactive2020: 'Overcrowded emergency rooms and unprioritized manual phone hotlines.',
    aiPreparedFuture: 'Automated multi-factor risk scoring prioritizes hypoxia and high-risk clusters instantly.',
    measurableGain: 'Sub-second risk stratification',
  },
  {
    domain: 'Medical Supply Chain',
    reactive2020: 'Blind district hoarding while neighboring hospitals faced acute oxygen shortages.',
    aiPreparedFuture: 'Real-time telemetry + optimization algorithms route ICU beds, ventilators, and O2 proactively.',
    measurableGain: 'Zero unmet demand under balanced load',
  },
  {
    domain: 'Urban Crowd Safety (SDG 11)',
    reactive2020: 'Blanket citywide lockdowns halting all movement and livelihoods.',
    aiPreparedFuture: 'Privacy-preserving edge crowd analytics reroute transit bottlenecks & boost HVAC purge.',
    measurableGain: 'Maintains safe < 1.3 p/m² density',
  },
];
