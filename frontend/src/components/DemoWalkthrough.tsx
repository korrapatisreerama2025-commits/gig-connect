import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Circle, Compass } from 'lucide-react';
import { Card } from './ui';

const SCENARIOS = [
  { id: 's1', title: '1. Worker Verification Queue', desc: 'Approve pending cooperative workers (Padma Kumari, Venkatesh Rao).', to: '/admin/verifications' },
  { id: 's2', title: '2. Opportunity Equity Audit', desc: 'Inspect Gini fairness index, peer comparisons, and export CSV.', to: '/admin/equity' },
  { id: 's3', title: '3. Welfare Early-Warning Scan', desc: 'Review explainable operational alerts requiring human oversight.', to: '/admin/welfare' },
  { id: 's4', title: '4. Dispute Mediation & Evidence', desc: 'Investigate the open tile-patching dispute and resolve it.', to: '/admin/disputes' },
  { id: 's5', title: '5. Locality Demand Forecasting', desc: 'Explore the Leaflet demand heatmap and next-month capacity plan.', to: '/admin/demand' },
  { id: 's6', title: '6. Audit Trail & Integrations', desc: 'Verify every logged admin action and SMS/translation adapter state.', to: '/admin/audit-logs' },
];

export const DemoWalkthrough: React.FC = () => {
  const [done, setDone] = useState<Record<string, boolean>>({});
  const completedCount = Object.values(done).filter(Boolean).length;

  return (
    <Card className="mb-6 border-emerald-200/80 bg-[#FAF8F4]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Compass className="h-5 w-5 text-[#14532D]" />
          <div>
            <h3 className="font-display text-base font-semibold text-[#1C1917]">Evaluator Demo Walkthrough</h3>
            <p className="text-xs text-[#57534E]">Track each key cooperative workflow during your live presentation.</p>
          </div>
        </div>
        <span className="tabular-nums rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#14532D] ring-1 ring-emerald-200">
          {completedCount} / {SCENARIOS.length} reviewed
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {SCENARIOS.map((s) => {
          const checked = !!done[s.id];
          return (
            <div
              key={s.id}
              className={`flex flex-col justify-between rounded-xl border p-3.5 transition-colors ${
                checked ? 'border-emerald-300 bg-emerald-50/70' : 'border-stone-200 bg-white'
              }`}
            >
              <button
                type="button"
                onClick={() => setDone({ ...done, [s.id]: !checked })}
                className="flex items-start gap-2 text-left"
              >
                {checked ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
                ) : (
                  <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />
                )}
                <div>
                  <p className={`text-xs font-bold ${checked ? 'text-[#14532D] line-through' : 'text-[#0F172A]'}`}>
                    {s.title}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">{s.desc}</p>
                </div>
              </button>
              <Link
                to={s.to}
                className="mt-2.5 inline-flex items-center gap-1 pl-6 text-[11px] font-semibold text-[#14532D] hover:underline"
              >
                Open module <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          );
        })}
      </div>
    </Card>
  );
};
