import React, { useMemo, useState } from 'react';
import { ExternalLink } from 'lucide-react';

type NewsTopic = 'all' | 'variants' | 'vaccination' | 'quarantine';
type NewsSort = 'recent' | 'priority';

interface PandemicAdvisory {
  id: string;
  date: string;
  sortOrderDate: number;
  topic: Exclude<NewsTopic, 'all'>;
  topicLabel: string;
  priority: 'High' | 'Standard';
  headline: string;
  summary: string;
  source: string;
  sourceUrl: string;
}

const PANDEMIC_ADVISORIES: PandemicAdvisory[] = [
  {
    id: 'adv-1',
    date: 'Dec 2026',
    sortOrderDate: 202612,
    topic: 'variants',
    topicLabel: 'Variants & Surveillance',
    priority: 'High',
    headline: 'Wastewater Genomic AI Cuts Respiratory Surge Detection Lag to 5 Days',
    summary:
      'Municipal public-health labs using machine-learning wastewater sequencing identify coronavirus sub-lineage spikes up to two weeks before hospital ER admissions rise.',
    source: 'WHO Disease Outbreak News',
    sourceUrl: 'https://www.who.int/emergencies/disease-outbreak-news',
  },
  {
    id: 'adv-2',
    date: 'Nov 2026',
    sortOrderDate: 202611,
    topic: 'vaccination',
    topicLabel: 'Vaccination',
    priority: 'High',
    headline: 'Updated Seasonal Booster Guidance for Elderly & High-Risk Cohorts',
    summary:
      'Health authorities advise prioritizing updated boosters for adults aged 60+, healthcare workers, and chronic respiratory patients before winter indoor peaks.',
    source: 'WHO Immunization Guidance',
    sourceUrl: 'https://www.who.int/emergencies/diseases/novel-coronavirus-2019/covid-19-vaccines',
  },
  {
    id: 'adv-3',
    date: 'Nov 2026',
    sortOrderDate: 202610,
    topic: 'quarantine',
    topicLabel: 'Quarantine & Safety',
    priority: 'High',
    headline: 'Home Isolation & Pulse-Oximetry Thresholds for Symptomatic Cases',
    summary:
      'Patients showing fever, anosmia, or persistent dry cough should isolate for 5–7 days, wear N95 masks around family, and seek immediate care if SpO₂ falls to 92% or below.',
    source: 'Public Health Clinical Protocol',
    sourceUrl: 'https://www.who.int/emergencies/diseases/novel-coronavirus-2019/advice-for-public',
  },
  {
    id: 'adv-4',
    date: 'Oct 2026',
    sortOrderDate: 202609,
    topic: 'variants',
    topicLabel: 'Variants & Surveillance',
    priority: 'Standard',
    headline: 'AI-Assisted Oxygen Demand Forecasting Prevents District Supply Bottlenecks',
    summary:
      'Automated ward telemetry links regional oxygen plants with hospital ICU occupancy projections to pre-position medical cylinders ahead of localized clusters.',
    source: 'Global Pandemic Preparedness Brief',
    sourceUrl: 'https://www.who.int/health-topics/coronavirus',
  },
  {
    id: 'adv-5',
    date: 'Oct 2026',
    sortOrderDate: 202608,
    topic: 'quarantine',
    topicLabel: 'Quarantine & Safety',
    priority: 'Standard',
    headline: 'Indoor Air Ventilation Standards (8–12 ACH) for Transit & Schools',
    summary:
      'Smart-city transit hubs and classrooms deploying HEPA air purifiers and crowd-density dispersion maintain safer respiratory transmission thresholds.',
    source: 'SDG 11 Resilient Spaces Update',
    sourceUrl: 'https://www.who.int/publications/i/item/9789240021280',
  },
  {
    id: 'adv-6',
    date: 'Sep 2026',
    sortOrderDate: 202607,
    topic: 'vaccination',
    topicLabel: 'Vaccination',
    priority: 'Standard',
    headline: 'Cold-Chain Thermal IoT Slashes Multi-Dose Vaccine Wastage Below 2.5%',
    summary:
      'AI clinic attendance forecasting paired with continuous cold-storage telemetry ensures rural immunization centers keep doses potent without over-thawing.',
    source: 'Immunization Supply Network',
    sourceUrl: 'https://www.who.int/teams/immunization-vaccines-and-biologicals',
  },
];

export const PandemicNewsPanel: React.FC = () => {
  const [topic, setTopic] = useState<NewsTopic>('all');
  const [sortBy, setSortBy] = useState<NewsSort>('recent');

  const items = useMemo(() => {
    const filtered =
      topic === 'all'
        ? PANDEMIC_ADVISORIES
        : PANDEMIC_ADVISORIES.filter((n) => n.topic === topic);

    return [...filtered].sort((a, b) => {
      if (sortBy === 'priority') {
        if (a.priority !== b.priority) return a.priority === 'High' ? -1 : 1;
      }
      return b.sortOrderDate - a.sortOrderDate;
    });
  }, [topic, sortBy]);

  return (
    <section id="pandemic-news" className="scroll-mt-24 py-12 border-t border-rose-200/70">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-mono text-rose-700 tracking-wide mb-1.5">
            07 · Pandemic-Only News & Health Advisories
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            Short Pandemic Briefings, Variant Alerts & Safety Updates
          </h2>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl mt-2">
            Filtered strictly to coronavirus and respiratory pandemic developments—filter by topic or sort by urgency and recency.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0 self-start">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-white rounded-lg border border-rose-200">
            {(
              [
                ['all', 'All Pandemic'],
                ['variants', 'Variants'],
                ['vaccination', 'Vaccination'],
                ['quarantine', 'Quarantine'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTopic(key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  topic === key
                    ? 'bg-rose-700 text-white'
                    : 'text-slate-700 hover:bg-rose-50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 bg-white rounded-lg border border-rose-200">
            <button
              type="button"
              onClick={() => setSortBy('recent')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                sortBy === 'recent'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              Recent
            </button>
            <button
              type="button"
              onClick={() => setSortBy('priority')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                sortBy === 'priority'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              High Priority
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {items.map((item) => (
          <article
            key={item.id}
            className="bg-white border border-rose-200/80 rounded-xl p-5 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                <span>
                  {item.topicLabel} · {item.date}
                </span>
                <span
                  className={`font-semibold whitespace-nowrap ${
                    item.priority === 'High' ? 'text-rose-700' : 'text-teal-700'
                  }`}
                >
                  {item.priority === 'High' ? '▲ Urgent' : '● Advisory'}
                </span>
              </div>
              <h3 className="text-base font-semibold text-slate-900 mt-2 leading-snug">
                {item.headline}
              </h3>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">{item.summary}</p>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500">{item.source}</span>
              <a
                href={item.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-rose-700 hover:text-rose-900 whitespace-nowrap"
              >
                <span>Read WHO</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};
