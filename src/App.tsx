import React, { useEffect, useState } from 'react';
import { ArrowDownRight, ArrowRight, PhoneCall } from 'lucide-react';
import { EmergencyNearbyLocator } from './components/EmergencyNearbyLocator';
import { OutbreakSimulator } from './components/OutbreakSimulator';
import { PandemicNewsPanel } from './components/PandemicNewsPanel';
import { ResourceAllocator } from './components/ResourceAllocator';
import { SmartCityCrowdMonitor } from './components/SmartCityCrowdMonitor';
import { SymptomTriageEngine } from './components/SymptomTriageEngine';
import { VaccinationStrategyPanel } from './components/VaccinationStrategyPanel';
import { VirusBackgroundEffects } from './components/VirusBackgroundEffects';
import { GROUP_FIVE_PROJECT, PANDEMIC_COMPARISON } from './data/projectData';

const ARCHITECTURE_MODULES = [
  {
    index: '01',
    title: 'Predictive Outbreak Modeling',
    summary: 'SEIR differential tracking paired with wastewater and mobility anomaly early warning.',
    href: '#outbreak-model',
  },
  {
    index: '02',
    title: 'Automated Symptom Screening & Precautions',
    summary: 'Vital and symptom risk classifier with immediate post-symptom safety checklist.',
    href: '#symptom-triage',
  },
  {
    index: '03',
    title: 'Hospitals, Ambulances, Oxygen & Quarantine',
    summary: 'Live Google Maps discovery, sorting, and routing to emergency care & quarantine wards.',
    href: '#nearby-safety',
  },
  {
    index: '04',
    title: 'Vaccination, Resources & Pandemic News',
    summary: 'AI immunization rollout planner, ICU/oxygen rebalancing, and pandemic-only updates.',
    href: '#vaccination-drive',
  },
];

const EMERGENCY_HELPLINES = [
  {
    number: '112',
    tel: '112',
    label: 'National Emergency Helpline',
    detail: 'Unified 24×7 police, medical & disaster dispatch',
  },
  {
    number: '108',
    tel: '108',
    label: 'Emergency Ambulance Service',
    detail: 'Rapid ambulance dispatch & critical hospital transport',
  },
  {
    number: '1075',
    tel: '1075',
    label: 'National Pandemic Control Room',
    detail: 'Official coronavirus testing, quarantine & vaccination guidance',
  },
  {
    number: '104',
    tel: '104',
    label: 'Medical Advice & Tele-Triage',
    detail: '24×7 symptom consultation & local hospital referral',
  },
  {
    number: '1800-180-1104',
    tel: '18001801104',
    label: 'National Health Portal Toll-Free',
    detail: 'Verified health advisories & public health support',
  },
  {
    number: '911 / 999',
    tel: '911',
    label: 'International Emergency Reference',
    detail: 'Use local emergency number when outside India',
  },
];

export default function App() {
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState<boolean>(false);

  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  return (
    <div className="min-h-screen text-slate-900 relative isolate">
      {/* Subtle Virus Microscopic Background Layer */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#fff5f5]"
      >
        <img
          src="/src/assets/images/virus_microscopic_backdrop_1796310604209.jpg"
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-25"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-rose-50/55 via-[#fff5f5]/45 to-rose-100/50" />
      </div>

      {/* Interactive Floating Virus Background & Pointer Animation */}
      <VirusBackgroundEffects />

      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Top Bar: strict 3-zone contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-rose-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            PandemicAI
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <a
              href="#outbreak-model"
              className="hover:text-rose-800 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Outbreak Model
            </a>
            <a
              href="#symptom-triage"
              className="hover:text-rose-800 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Symptom Triage
            </a>
            <a
              href="#nearby-safety"
              className="hover:text-rose-800 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Safety Map
            </a>
            <a
              href="#vaccination-drive"
              className="hover:text-rose-800 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Vaccination
            </a>
            <a
              href="#emergency-numbers"
              className="hover:text-rose-800 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Helplines
            </a>
          </nav>

          <a
            href="#nearby-safety"
            className="px-4 py-2 text-xs font-semibold text-white bg-rose-700 hover:bg-rose-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Find Care Near Me
          </a>
        </div>
      </header>

      <main id="top" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Hero Split Section */}
        <section className="pt-10 pb-12 lg:pt-14 lg:pb-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-between gap-6">
              <div>
                <p className="text-xs font-mono text-rose-800 mb-3">
                  Group {GROUP_FIVE_PROJECT.groupNumber} Mini Project · SDG 3 & SDG 11 Alignment
                </p>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12] [text-wrap:balance]">
                  {GROUP_FIVE_PROJECT.title}
                </h1>
                <p className="text-base sm:text-lg text-slate-700 leading-relaxed max-w-2xl mt-5">
                  {GROUP_FIVE_PROJECT.abstract}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href="#nearby-safety"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-rose-700 hover:bg-rose-800 rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>Track Hospitals, Ambulance & Oxygen</span>
                  <ArrowDownRight className="w-4 h-4" />
                </a>
                <a
                  href="#vaccination-drive"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-slate-800 bg-white border border-rose-200 hover:bg-rose-50 rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>Vaccination Planner</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            </div>

            {/* Interactive System Pipeline Overview */}
            <div className="lg:col-span-5 bg-white/95 border border-rose-200/80 rounded-xl p-6 flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-sm font-semibold text-slate-900">
                  Integrated AI Pandemic Defense
                </h2>
                <span className="text-xs font-mono text-rose-700">Live Modules</span>
              </div>

              <div className="divide-y divide-slate-100">
                {ARCHITECTURE_MODULES.map((mod) => (
                  <a
                    key={mod.index}
                    href={mod.href}
                    className="group py-3 first:pt-1 last:pb-1 flex items-start justify-between gap-4 hover:bg-rose-50/50 rounded-md px-2 -mx-2 transition-colors"
                  >
                    <div className="flex items-start gap-3">
                      <span className="font-mono tabular-nums text-xs font-semibold text-rose-700 pt-0.5">
                        {mod.index}.
                      </span>
                      <div>
                        <div className="text-sm font-semibold text-slate-900 group-hover:text-rose-800 transition-colors">
                          {mod.title}
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                          {mod.summary}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-rose-700 shrink-0 mt-0.5 transition-colors" />
                  </a>
                ))}
              </div>
            </div>
          </div>

          {/* 4-Column Claim-to-Proof Summary Strip */}
          <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4 bg-white/95 border border-rose-200/80 rounded-xl p-5">
            <div className="lg:border-r lg:border-rose-100 lg:pr-4">
              <div className="text-xs text-slate-500">Outbreak Forecast Horizon</div>
              <div className="text-xl font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                120 Days
              </div>
              <div className="text-xs text-slate-500 mt-0.5">SEIR early-warning projection</div>
            </div>
            <div className="lg:border-r lg:border-rose-100 lg:pr-4">
              <div className="text-xs text-slate-500">Live Safety Tracking</div>
              <div className="text-xl font-semibold font-mono tabular-nums text-rose-700 mt-0.5">
                4 Facility Types
              </div>
              <div className="text-xs text-slate-500 mt-0.5">Hospital · Ambulance · O₂ · Quarantine</div>
            </div>
            <div className="lg:border-r lg:border-rose-100 lg:pr-4">
              <div className="text-xs text-slate-500">Immunization Defense</div>
              <div className="text-xl font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                Herd Planner
              </div>
              <div className="text-xs text-slate-500 mt-0.5">AI prioritization & cold-chain</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Sustainable Development Goals</div>
              <div className="text-xl font-semibold font-mono tabular-nums text-rose-700 mt-0.5">
                SDG 3 & 11
              </div>
              <div className="text-xs text-slate-500 mt-0.5">Health & resilient smart spaces</div>
            </div>
          </div>
        </section>

        {/* Interactive Module 01: Predictive SEIR Simulator */}
        <OutbreakSimulator />

        {/* Interactive Module 02: Automated Symptom Triage + Precautions */}
        <SymptomTriageEngine />

        {/* Interactive Module 03: Real-Time Nearby Hospital, Ambulance, Oxygen & Quarantine Locator */}
        <EmergencyNearbyLocator />

        {/* Interactive Module 04: Vaccination & Herd Immunity Drive */}
        <VaccinationStrategyPanel />

        {/* Interactive Module 05: Smart Hospital Resource Allocator */}
        <ResourceAllocator />

        {/* Interactive Module 06: SDG 11 Smart City Crowd Monitoring */}
        <SmartCityCrowdMonitor />

        {/* Interactive Module 07: Pandemic-Only News Updates & Advisories */}
        <PandemicNewsPanel />

        {/* Section 08: Corona Pandemic Readiness Comparison, SDGs & Group 5 Roster */}
        <section id="group-five" className="scroll-mt-24 py-12 border-t border-rose-200/70 space-y-10">
          <div>
            <p className="text-xs font-mono text-rose-700 tracking-wide mb-1.5">
              Pandemic Preparedness & Project Documentation
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
              If a Coronavirus-Scale Pandemic Recurs: Reactive 2020 vs. AI-Enabled Response
            </h2>
            <p className="text-sm sm:text-base text-slate-600 max-w-3xl mt-2">
              Instead of relying on lagging manual case counts and blanket shutdowns, integrating machine learning across surveillance, clinical triage, supply logistics, vaccination, and urban mobility enables targeted, rapid containment.
            </p>

            <div className="mt-6 bg-white border border-rose-200/80 rounded-xl p-6 overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 text-xs">
                    <th className="py-3 pr-4 font-medium">Response Domain</th>
                    <th className="py-3 px-4 font-medium">2020 Reactive Approach</th>
                    <th className="py-3 px-4 font-medium">AI-Prepared Future Response</th>
                    <th className="py-3 pl-4 font-medium">Operational Advantage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {PANDEMIC_COMPARISON.map((row) => (
                    <tr key={row.domain} className="align-top">
                      <td className="py-3.5 pr-4 font-semibold text-slate-900 whitespace-nowrap">
                        {row.domain}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">{row.reactive2020}</td>
                      <td className="py-3.5 px-4 text-slate-800 font-medium">
                        {row.aiPreparedFuture}
                      </td>
                      <td className="py-3.5 pl-4 font-mono text-xs font-semibold text-teal-700 whitespace-nowrap">
                        {row.measurableGain}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* SDG Alignment + Group 5 Team Members */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-5 bg-white border border-rose-200/80 rounded-xl p-6 flex flex-col justify-between gap-6">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  UN Sustainable Development Goal Alignment
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Mapped directly to Group 5 mini-project impact objectives
                </p>
              </div>

              <div className="space-y-4">
                {GROUP_FIVE_PROJECT.sdgs.map((sdg) => (
                  <div
                    key={sdg.code}
                    className="p-4 bg-rose-50/50 border border-rose-200/70 rounded-lg space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-slate-900">{sdg.name}</span>
                      <span className="font-mono text-xs font-semibold text-rose-700">
                        {sdg.code}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{sdg.summary}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 bg-white border border-rose-200/80 rounded-xl p-6 flex flex-col justify-between gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">
                    Group 5 Mini Project Team
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {GROUP_FIVE_PROJECT.title}
                  </p>
                </div>
                <span className="font-mono tabular-nums text-xs font-semibold text-slate-600">
                  Group No. 05 · 4 Members
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 text-xs">
                      <th className="py-2.5 pr-4 font-medium">Enrollment / Roll No.</th>
                      <th className="py-2.5 px-4 font-medium">Student Name</th>
                      <th className="py-2.5 pl-4 font-medium">AI Module Focus</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {GROUP_FIVE_PROJECT.members.map((member) => (
                      <tr key={member.rollNo}>
                        <td className="py-3 pr-4 font-mono tabular-nums text-xs font-semibold text-rose-700 whitespace-nowrap">
                          {member.rollNo}
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-900 whitespace-nowrap">
                          {member.name}
                        </td>
                        <td className="py-3 pl-4 text-xs text-slate-600">{member.focusArea}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        {/* Emergency Helplines Section at the End */}
        <section id="emergency-numbers" className="scroll-mt-24 py-12 border-t border-rose-200/70">
          <div className="bg-white border border-rose-300 rounded-xl p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-rose-100">
              <div>
                <p className="text-xs font-mono text-rose-700 tracking-wide mb-1.5">
                  24×7 Rapid Emergency & Pandemic Helplines
                </p>
                <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
                  Emergency Numbers for Immediate Medical Assistance
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1.5 max-w-2xl">
                  If blood oxygen drops to 92% or below, breathing becomes difficult, or an ambulance is needed urgently, call these verified emergency helplines directly.
                </p>
              </div>
              <a
                href="tel:108"
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-rose-700 hover:bg-rose-800 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
              >
                <PhoneCall className="w-3.5 h-3.5" />
                <span>Call Ambulance (108)</span>
              </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
              {EMERGENCY_HELPLINES.map((item) => (
                <a
                  key={item.number}
                  href={`tel:${item.tel}`}
                  className="p-4 bg-rose-50/60 border border-rose-200 hover:border-rose-400 hover:bg-rose-50 rounded-lg transition-colors flex flex-col justify-between gap-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xl font-bold font-mono tabular-nums text-rose-800">
                      {item.number}
                    </span>
                    <span className="text-[11px] font-semibold text-rose-700">Tap to Call</span>
                  </div>
                  <div className="text-sm font-semibold text-slate-900">{item.label}</div>
                  <p className="text-xs text-slate-600">{item.detail}</p>
                </a>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-rose-200/80 bg-white mt-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <div>
            <span className="font-semibold text-slate-800">{GROUP_FIVE_PROJECT.title}</span>
            <span className="mx-2 text-slate-300">·</span>
            <span>Group 5 Mini Project</span>
            <span className="mx-2 text-slate-300">·</span>
            <span className="font-mono text-rose-700 font-semibold">Emergency: 112 / 108</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <a href="#outbreak-model" className="hover:text-rose-800 transition-colors">
              Outbreak Model
            </a>
            <a href="#symptom-triage" className="hover:text-rose-800 transition-colors">
              Symptom Triage
            </a>
            <a href="#nearby-safety" className="hover:text-rose-800 transition-colors">
              Safety Map
            </a>
            <a href="#vaccination-drive" className="hover:text-rose-800 transition-colors">
              Vaccination
            </a>
            <a href="#pandemic-news" className="hover:text-rose-800 transition-colors">
              Pandemic News
            </a>
            <a href="#emergency-numbers" className="hover:text-rose-800 transition-colors">
              Emergency Numbers
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
