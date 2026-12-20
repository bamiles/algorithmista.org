import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';

const BUCKET_BAR_COLORS = {
  b_strong: '#f59e0b',
  b_mod: '#d97706',
  b_slight: 'rgba(245, 158, 11, 0.5)',
  even: '#52525b',
  a_slight: 'rgba(56, 189, 248, 0.5)',
  a_mod: '#0284c7',
  a_strong: '#38bdf8',
};

function FavorabilityDistributionTooltip({ active, payload, neutralCount }) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;
  const share = neutralCount ? ((row.count / neutralCount) * 100).toFixed(1) : '0.0';
  return (
    <div className="rounded border border-zinc-700 bg-zinc-950/95 px-3 py-2 shadow-xl font-mono text-[11px] space-y-1 min-w-[205px]">
      <div className="text-zinc-300 border-b border-zinc-800 pb-1">{row.detail}</div>
      <div className="flex items-center justify-between gap-4">
        <span className="text-zinc-400">Agents</span>
        <span className="text-zinc-100 tabular-nums">
          {row.count} <span className="text-zinc-500">({share}%)</span>
        </span>
      </div>
    </div>
  );
}

export default function ScoreDistributionChart({
  distribution,
  stanceBreakdown,
  neutralCount,
  favorabilityThreshold,
}) {
  const opposeThreshold = 100 - favorabilityThreshold;

  return (
    <div className="lg:col-span-7 rounded-md border border-zinc-800 bg-[#111114] p-5 flex flex-col justify-between space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-mono text-xs uppercase tracking-wider text-zinc-300">
            Score Distribution
          </h3>
          <p className="text-xs text-zinc-500 mt-0.5">
            Distribution across the {neutralCount} non-advocates (0% = fully opposed, 50% = neutral, 100% = fully in favor)
          </p>
        </div>
      </div>

      <div className="h-48 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={distribution} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
            <CartesianGrid stroke="#1f1f23" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: '#71717a', fontSize: 10, fontFamily: 'monospace' }}
              stroke="#27272a"
            />
            <YAxis
              allowDecimals={false}
              tick={{ fill: '#71717a', fontSize: 10, fontFamily: 'monospace' }}
              stroke="#27272a"
            />
            <Tooltip
              cursor={{ fill: 'rgba(63, 63, 70, 0.25)' }}
              content={<FavorabilityDistributionTooltip neutralCount={neutralCount} />}
            />
            <Bar dataKey="count" radius={[2, 2, 0, 0]} isAnimationActive={false}>
              {distribution.map((entry) => (
                <Cell key={entry.key} fill={BUCKET_BAR_COLORS[entry.tone] || '#71717a'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="pt-2 border-t border-zinc-800/60 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-zinc-500 tabular-nums">
        <span>
          Among undecided ({opposeThreshold + 1}–{favorabilityThreshold - 1}%) —{' '}
          <span className="text-sky-400">More In Favor: {stanceBreakdown.undecidedLeanFavor}</span> ·{' '}
          <span className="text-zinc-300">Neutral: {stanceBreakdown.undecidedEven}</span> ·{' '}
          <span className="text-amber-400">More Opposed: {stanceBreakdown.undecidedLeanOpposed}</span>
        </span>
      </div>
    </div>
  );
}
