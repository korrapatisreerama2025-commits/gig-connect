import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { SlidersHorizontal } from 'lucide-react';
import { apiRequest } from '../services/api';
import { MatchRecommendation, ServiceCategory } from '../types';
import { Badge, Button, Card } from './ui';

const DEFAULT_WEIGHTS = {
  skill: 30,
  distance: 20,
  availability: 20,
  experience: 10,
  rating: 10,
  workload_fairness: 10,
};

export const MatchingWeightSimulator: React.FC = () => {
  const { data: categories = [] } = useQuery<ServiceCategory[]>({
    queryKey: ['categories'],
    queryFn: () => apiRequest('/services/categories'),
  });
  const [categoryId, setCategoryId] = useState('');
  const [locality, setLocality] = useState('Madhapur');
  const [weights, setWeights] = useState(DEFAULT_WEIGHTS);
  const [results, setResults] = useState<MatchRecommendation[]>([]);
  const [loading, setLoading] = useState(false);

  const runSimulation = async () => {
    const cid = categoryId || categories[0]?.id;
    if (!cid) return;
    setLoading(true);
    try {
      const res = await apiRequest<{ recommendations: MatchRecommendation[] }>('/matching/recommend', {
        method: 'POST',
        body: JSON.stringify({ category_id: cid, locality, limit: 8 }),
      });
      setResults(res.recommendations || []);
    } finally {
      setLoading(false);
    }
  };

  const totalWeight = Object.values(weights).reduce((a, b) => a + b, 0) || 1;

  const reranked = useMemo(() => {
    return [...results]
      .map((r) => {
        const b = r.score_breakdown || {};
        const score =
          ((b.skill || 0) * weights.skill +
            (b.distance || 0) * weights.distance +
            (b.availability || 0) * weights.availability +
            (b.experience || 0) * weights.experience +
            (b.rating || 0) * weights.rating +
            (b.workload_fairness || 0) * weights.workload_fairness) /
          totalWeight;
        return { ...r, sim_score: Math.round(score * 10) / 10 };
      })
      .sort((a, b) => b.sim_score - a.sim_score);
  }, [results, weights, totalWeight]);

  return (
    <Card className="mt-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-5 w-5 text-[#14532D]" />
          <div>
            <h3 className="font-display text-lg font-semibold text-[#1C1917]">Matching Weight Simulator</h3>
            <p className="text-xs text-[#57534E]">
              Drag sliders to see how cooperative matching weights re-rank real workers live.
            </p>
          </div>
        </div>
        <Button size="sm" variant="outline" onClick={() => setWeights(DEFAULT_WEIGHTS)}>
          Reset Defaults
        </Button>
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <select
          value={categoryId || categories[0]?.id || ''}
          onChange={(e) => setCategoryId(e.target.value)}
          className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium"
        >
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select
          value={locality}
          onChange={(e) => setLocality(e.target.value)}
          className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium"
        >
          {['Madhapur', 'Gachibowli', 'Kukatpally', 'Secunderabad', 'LB Nagar', 'Banjara Hills'].map((l) => (
            <option key={l} value={l}>{l}</option>
          ))}
        </select>
        <Button size="sm" onClick={runSimulation} disabled={loading}>
          {loading ? 'Simulating...' : 'Load Workers & Simulate'}
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3 rounded-xl bg-[#FAF8F4] p-4">
          {(Object.keys(weights) as (keyof typeof weights)[]).map((k) => (
            <div key={k} className="text-xs">
              <div className="mb-1 flex justify-between">
                <span className="font-semibold capitalize text-[#1C1917]">{k.replace(/_/g, ' ')}</span>
                <span className="tabular-nums font-bold text-[#14532D]">
                  {weights[k]} ({Math.round((weights[k] / totalWeight) * 100)}%)
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={60}
                value={weights[k]}
                onChange={(e) => setWeights({ ...weights, [k]: Number(e.target.value) })}
                className="w-full accent-[#14532D]"
              />
            </div>
          ))}
        </div>

        <div className="space-y-2.5">
          {reranked.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              Click <strong>Load Workers &amp; Simulate</strong> to fetch live workers and test weight combinations.
            </p>
          ) : (
            reranked.map((w, idx) => (
              <div key={w.worker_id} className="flex items-center justify-between rounded-xl border border-stone-200 bg-white p-3 text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#14532D] font-bold text-white">
                    {idx + 1}
                  </span>
                  <div>
                    <p className="font-semibold text-[#1C1917]">{w.full_name}</p>
                    <p className="text-[11px] text-slate-500">{w.locality} • {w.active_jobs} active job(s)</p>
                  </div>
                </div>
                <Badge tone="green">{w.sim_score}%</Badge>
              </div>
            ))
          )}
        </div>
      </div>
    </Card>
  );
};
